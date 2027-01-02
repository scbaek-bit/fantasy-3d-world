/* ════════════════════════════════════════════════════════════════════════════
   🐾 팡팡 펫 월드 (PANGPANG PET WORLD) — js/petland-v175-outer-mobs.js · v175 병렬 2
   "들판·숲·연못 야생 몬스터 · 테이밍 완성 — 구역별 InstancedMesh 1콜 야생 몹 + QuestTame 연동"
   ────────────────────────────────────────────────────────────────────────────
   ■ 신규 독립 모듈 — 기존 v173/v174 구역 모듈은 손대지 않고 '얹기만' 한다.
     · index.html 에 이 스크립트 1줄만 추가(petland-v174-zones-ruins.js 바로 뒤).
     · v174-zones-ruins.js 의 서리 설원/고대 유적 몹 계약(InstancedMesh 1콜 · DynamicDrawUsage ·
       QuestTame 테이밍/처치 · 컨텍스트 [테이밍 시도 · 종명])을 그대로 따른다.
   ■ 1) 구역별 야생 몬스터 (본 패스 드로우콜 각 1콜 · InstancedMesh 1개 · DynamicDrawUsage)
        햇살 들판 (meadow · Lv.1~3) 8마리 : 초록 슬라임×4 · 들토끼×2 · 꼬마 들소×2
        속삭임 숲 (forest · Lv.3~6) 8마리 : 숲 버섯×4   · 꼬마 늑대×2 · 밤부엉이×2
        달빛 연못 (pond   · Lv.4~7) 6마리 : 물방울 정령×3 · 달빛 개구리×2 · 꼬마 거북×1
        · 로우폴리 합성 지오메트리(구역 테마 3종: 들판 초원 짐승 · 숲 버섯 생물 · 연못 물방울 생물)
          버텍스 컬러 × 인스턴스 컬러(종족 색) · 종족별 크기/스킬.
        · 저사양(low: W.quality low/ultra · W.lowFps · W.particleScale<=0.5) 빌드 시 구역마다 5마리로 축소
          (들판 2/2/1 · 숲 2/2/1 · 연못 2/2/1 비율 유지).
        · 각 구역의 기존 구역 그룹(v174Zone-meadow / v174Zone-forest / v174Zone-pond)의 자식으로 부착
          → 구역 이탈 시 그룹 visible=false 와 함께 자동 숨김(0 드로우콜!).
   ■ 2) 생동감 있는 저비용 AI (프레임당 인스턴스 행렬 1회 갱신)
        · 각 몹은 지형 heightAt(x,z) (meadowHeightAt / heightAtForest / heightAtPond)에 정확히 착지.
        · 홈 반경 5~10m 부드러운 배회 — 홈 주변 목표점을 고르고(결정적) 일정 속도로 이동 → 도착하면 잠시 쉼.
          이동 방향으로 ry 를 부드럽게 회전(lerpAngle) · 경계/개울/호수/포탈·스폰 광장은 목표·이동에서 제외.
        · 바운스(깡충: abs(sin)+스쿼시) · 부유(호버: 밤부엉이 1.25m · 물방울 정령 0.85m) · 숨쉬기 바운스.
        · 처치(dying) 연출 — 0.8초 축소·회전 후 active=false · dead=true (인스턴스 스케일 0).
        · 테이밍 성공 → active=false · _v173Tamed=true (인스턴스 스케일 0 · 재진입 리스폰에서도 유지).
   ■ 3) QuestTame 테이밍 · 처치 100% 연동
        · 각 몹 = { src · ko · hp · maxHp · active · dying · x · z · _v173Tamed } →
          D.QuestTame.canTame(mob) · offerSnack(mob, snackId) · tryTame(mob, { snackId }) 그대로 동작.
        · 신규 7종은 D.QuestTame.MONSTER_SPECIES 에 추가 등록(초록 슬라임=blob/green_blob ·
          들토끼=big/bunny 는 기존 등록 그대로) — 종족별 이름 · 지급 펫(D.PETS) · 선호 간식.
        · 처치: defeatMob(몹|인덱스) → dying 연출 + D.QuestTame.notify('wildKill', 1, { src })
          (햇살 들판 처치 퀘스트 q2 · 같은 종 3회 처치 테이밍 조건에 그대로 반영)
        · 5.2m 이내 접근 시 컨텍스트 [테이밍 시도 · 종명](type v175tame) + E 키/탭 → 선호 간식으로 영입.
        · QuestTame.updateTameBadge 래퍼 — 배지 계산 중에만 구역 몹을 W.wildV93.pool 에 잠깐 넣었다 뺀다
          (머리 위 '포획 가능!' 배지 · 영구 등록 0).
   ■ 4) 공개 API — window.D.OuterMobs (= D.V175OuterMobs · window.V175OuterMobs)
        version · name · module · OUTER_ZONES · SPECIES · ROSTER · ROSTER_LOW
        planOuterMobs(zone, opts) · zonePassable(zone, x, z, margin) · groundAt(zone, x, z)
        mobsOf(zone) · meadowMobs() · forestMobs() · pondMobs() · mobsStats(zone)
        meadowMobsStats() · forestMobsStats() · pondMobsStats()
        canTameNearest(zone) · tryTameNearest(zone, opts) · defeatMob(mobOrIdx) · interactFromContext(e)
        install() · state()
   ※ index.html 한 줄 : <script src="js/petland-v175-outer-mobs.js?v=180"></script> (petland-v174-zones-ruins.js 뒤)
   ════════════════════════════════════════════════════════════════════════════ */
(function (root) {
'use strict';

var D = root.CPL = root.CPL || {};
var W = D.W || (D.W = {});
var VERSION = 175;
var NAME = 'OuterMobs';
var MODULE = 'js/petland-v175-outer-mobs.js';
var Z = D.Zones || null;
if (!Z || typeof Z.currentZone !== 'function') return;   /* v173 zones 모듈 필수 */
if (D.V175OuterMobs && D.V175OuterMobs.version === VERSION) return;

var THREE = root.THREE || null;
var doc = root.document || null;
var TAU = Math.PI * 2;

/* ================================================================ 0) 작은 수학 헬퍼 (순수) */
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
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
function lerpAngle(a, b, k) {
  var d = b - a;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return a + d * k;
}
function now() { return (typeof Date !== 'undefined' && Date.now) ? Date.now() : 0; }
function toast(msg, tone) { try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast(msg, tone || 'good'); } catch (e) {} }
function questTame() { try { return D.QuestTame || root.QuestTame || null; } catch (e) { return null; } }

/* ================================================================ 1) 구역 상수 · 종족 정의 · 로스터 */
/* v174 구역 모듈의 상수와 일치 — 포탈/스폰/호수/개울 위치는 구역 지형과 같은 좌표계 */
var OUTER_ZONES = {
  meadow: {
    id: 'meadow', ko: '햇살 들판', en: 'SUNLIT MEADOW', groupName: 'v174Zone-meadow',
    R: 220, MIN_R: 44, MAX_R: 208,
    SPAWN: { x: 0, z: 46, r: 24 }, PORTAL: { x: 0, z: 52.5, r: 12 }
  },
  forest: {
    id: 'forest', ko: '속삭임 숲', en: 'WHISPERING FOREST', groupName: 'v174Zone-forest',
    R: 240, MIN_R: 58, MAX_R: 224,
    SPAWN: { x: 0, z: 46, r: 24 }, PORTAL: { x: 0, z: 52.5, r: 12 },
    STREAM_PAD: 10
  },
  pond: {
    id: 'pond', ko: '달빛 연못', en: 'MOONLIT POND', groupName: 'v174Zone-pond',
    R: 200, MIN_R: 74, MAX_R: 184,
    SPAWN: { x: 0, z: 80, r: 20 }, PORTAL: { x: 0, z: 86.5, r: 12 },
    LAKE_R: 68, LAKE_PAD: 2.6
  }
};
var ZONE_IDS = ['meadow', 'forest', 'pond'];

/* 종족 정의 — hp/크기/색/속도/배회 반경 5~10m/바운스·부유/지급 펫/선호 간식 */
var SPECIES = {
  'blob/green_blob':    { ko: '초록 슬라임',  hp: 34, size: 0.78, color: 0x7ed957, spd: 1.35, roam: [5, 7],  hover: 0,    hop: 0,    bob: 0.14, freq: 3.1, pet: 'caterpillar', snack: 'pink_donut' },
  'big/bunny':          { ko: '들토끼',      hp: 42, size: 0.86, color: 0xf3e6cf, spd: 2.10, roam: [6, 9],  hover: 0,    hop: 0.36, bob: 0,    freq: 4.4, pet: 'bunny',       snack: 'carrot_jelly' },
  'big/little_bison':   { ko: '꼬마 들소',    hp: 72, size: 1.12, color: 0x9a6b3f, spd: 1.10, roam: [5, 8],  hover: 0,    hop: 0,    bob: 0.07, freq: 2.2, pet: 'cow',         snack: 'gold_burger' },
  'blob/forest_shroom': { ko: '숲 버섯',      hp: 54, size: 0.92, color: 0xe2584e, spd: 1.05, roam: [5, 8],  hover: 0,    hop: 0,    bob: 0.10, freq: 2.5, pet: 'koala',       snack: 'parfait' },
  'big/little_wolf':    { ko: '꼬마 늑대',    hp: 78, size: 1.00, color: 0x8fa3b8, spd: 1.95, roam: [6, 10], hover: 0,    hop: 0.16, bob: 0,    freq: 3.4, pet: 'dog',         snack: 'berry_cupcake' },
  'flying/night_owl':   { ko: '밤부엉이',    hp: 58, size: 0.95, color: 0xb08ad6, spd: 1.75, roam: [6, 10], hover: 1.25, hop: 0,    bob: 0.20, freq: 3.2, pet: 'parrot',      snack: 'moon_latte' },
  'flying/water_wisp':  { ko: '물방울 정령',  hp: 46, size: 0.85, color: 0x6fd3ff, spd: 1.35, roam: [5, 8],  hover: 0.85, hop: 0,    bob: 0.20, freq: 2.1, pet: 'fish',        snack: 'icecream' },
  'blob/moon_frog':     { ko: '달빛 개구리',  hp: 56, size: 0.90, color: 0x6fae6a, spd: 1.65, roam: [5, 8],  hover: 0,    hop: 0.42, bob: 0,    freq: 3.8, pet: 'crab',        snack: 'moon_latte' },
  'blob/little_turtle': { ko: '꼬마 거북',    hp: 88, size: 1.05, color: 0x4f9d7a, spd: 0.85, roam: [5, 7],  hover: 0,    hop: 0,    bob: 0.06, freq: 1.7, pet: 'penguin',     snack: 'pink_donut' }
};

/* 구역별 로스터 — 순서 그대로 idx 0..n-1 (종족 수 비율 유지) */
var ROSTER = {
  meadow: ['blob/green_blob', 'blob/green_blob', 'blob/green_blob', 'blob/green_blob', 'big/bunny', 'big/bunny', 'big/little_bison', 'big/little_bison'],
  forest: ['blob/forest_shroom', 'blob/forest_shroom', 'blob/forest_shroom', 'blob/forest_shroom', 'big/little_wolf', 'big/little_wolf', 'flying/night_owl', 'flying/night_owl'],
  pond:   ['flying/water_wisp', 'flying/water_wisp', 'flying/water_wisp', 'blob/moon_frog', 'blob/moon_frog', 'blob/little_turtle']
};
/* 저사양(low) — 구역마다 5마리로 자동 축소 (비율 유지) */
var ROSTER_LOW = {
  meadow: ['blob/green_blob', 'blob/green_blob', 'big/bunny', 'big/bunny', 'big/little_bison'],
  forest: ['blob/forest_shroom', 'blob/forest_shroom', 'big/little_wolf', 'big/little_wolf', 'flying/night_owl'],
  pond:   ['flying/water_wisp', 'flying/water_wisp', 'blob/moon_frog', 'blob/moon_frog', 'blob/little_turtle']
};
var SEEDS = { meadow: 0x1753A10E, forest: 0x175F02E5, pond: 0x175B0D77 };

/* ================================================================ 2) 지형 · 통행 판정 (순수) */
function streamZf(x) {
  var F = D.V174Zones;
  if (F && typeof F.streamZ === 'function') return F.streamZ(x);
  x = +x || 0;
  return -36 + 16 * Math.sin(x * 0.033) + 5 * Math.sin(x * 0.011 + 1.0);
}
/* 각 구역 지형 높이 — v174 모듈의 heightAt 과 같은 함수를 그대로 사용 */
function groundAt(zone, x, z) {
  var M = D.V174ZonesMeadow, F = D.V174Zones;
  if (zone === 'meadow') {
    if (M && typeof M.heightAt === 'function') return M.heightAt(x, z);
    if (typeof Z.meadowHeightAt === 'function') return Z.meadowHeightAt(x, z);
  } else if (zone === 'forest') {
    if (F && typeof F.heightAtForest === 'function') return F.heightAtForest(x, z);
    if (typeof Z.heightAtForest === 'function') return Z.heightAtForest(x, z);
  } else if (zone === 'pond') {
    if (F && typeof F.heightAtPond === 'function') return F.heightAtPond(x, z);
    if (typeof Z.heightAtPond === 'function') return Z.heightAtPond(x, z);
  }
  return 0;
}
/* 몹이 설 수 있는 자리인가 — 경계 · 포탈/스폰 광장 · 입구 길 · 풍차/이정표 · 개울 · 호수 밖 */
function zonePassable(zone, x, z, margin) {
  margin = margin || 0;
  var zc = OUTER_ZONES[zone]; if (!zc) return false;
  if (!isFinite(x) || !isFinite(z)) return false;
  var r = Math.hypot(x, z);
  if (r < zc.MIN_R - margin || r > zc.MAX_R + margin) return false;
  if (Math.hypot(x - zc.PORTAL.x, z - zc.PORTAL.z) < zc.PORTAL.r + margin) return false;
  if (Math.hypot(x - zc.SPAWN.x, z - zc.SPAWN.z) < zc.SPAWN.r + margin) return false;
  if (zone === 'meadow') {
    if (Math.abs(x) < 7 + margin && z > 28 && z < 64) return false;          /* 입구 길 */
    if (Math.hypot(x - 64, z + 46) < 11 + margin) return false;              /* 풍차 터 */
    if (Math.hypot(x + 11, z - 33) < 6 + margin) return false;               /* 이정표 */
  } else if (zone === 'forest') {
    if (Math.abs(z - streamZf(x)) < zc.STREAM_PAD + margin) return false;    /* 숲속 개울 + 둑 */
  } else if (zone === 'pond') {
    if (r < zc.LAKE_R + zc.LAKE_PAD + margin) return false;                  /* 중앙 호수 + 둑 */
    if (Math.abs(x) < 8 + margin && z > 56) return false;                    /* 남쪽 입구 길 */
  }
  return true;
}

/* ================================================================ 3) 배치 계획 (순수 · 결정적) */
function planOuterMobs(zone, opts) {
  opts = opts || {};
  var zc = OUTER_ZONES[zone]; if (!zc) return [];
  var low = !!opts.low;
  var roster = (low ? ROSTER_LOW[zone] : ROSTER[zone]) || [];
  var rnd = mulberry32(opts.seed != null ? opts.seed : SEEDS[zone]);
  var out = [], guard = 0;
  while (out.length < roster.length && guard++ < 1400) {
    var src = roster[out.length];
    var def = SPECIES[src];
    if (!def) continue;
    var a = rnd() * TAU, r = zc.MIN_R + rnd() * (zc.MAX_R - zc.MIN_R);
    var x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!zonePassable(zone, x, z, 2.5)) continue;
    var tooClose = false;
    for (var i = 0; i < out.length; i++) { if (Math.hypot(out[i].x - x, out[i].z - z) < 14) { tooClose = true; break; } }
    if (tooClose) continue;
    var roam = +(def.roam[0] + rnd() * (def.roam[1] - def.roam[0])).toFixed(2);
    out.push({
      idx: out.length, zone: zone, src: src, ko: def.ko, hp: def.hp, maxHp: def.hp, size: def.size,
      color: def.color, spd: def.spd, hover: def.hover, hop: def.hop, bob: def.bob, freq: def.freq,
      x: +x.toFixed(2), z: +z.toFixed(2), homeX: +x.toFixed(2), homeZ: +z.toFixed(2),
      tx: +x.toFixed(2), tz: +z.toFixed(2), waitT: +(0.3 + rnd() * 1.5).toFixed(2),
      phase: +(rnd() * TAU).toFixed(3), ry: +(rnd() * TAU).toFixed(3), roam: roam
    });
  }
  return out;
}

/* ================================================================ 4) 상태 */
var packs = { meadow: null, forest: null, pond: null };
var lastZone = null;
var pendingRespawn = { meadow: false, forest: false, pond: false };
var HOOKED = { update: false, enterZone: false, find: false, ctx: false, events: false, tameBadge: false, install: false };
var state = {
  frames: 0, builds: 0, respawns: 0, errors: 0, hookErrors: 0, lastError: '',
  tames: 0, kills: 0, speciesAdded: 0, tamesFail: 0
};

function normOuterId(id) {
  if (id === 'v174meadow' || id === 'v174-meadow' || id === 'v174zonesmeadow' || id === 'sunlit-meadow') return 'meadow';
  if (id === 'v174forest' || id === 'v174-forest' || id === 'v174z-forest') return 'forest';
  if (id === 'v174pond' || id === 'v174-pond' || id === 'v174z-pond') return 'pond';
  return (id === 'meadow' || id === 'forest' || id === 'pond') ? id : null;
}
function currentOuterZone() {
  try {
    var z = (Z && typeof Z.currentZone === 'function') ? Z.currentZone() : null;
    return (z === 'meadow' || z === 'forest' || z === 'pond') ? z : null;
  } catch (e) { return null; }
}
function isLowSpec() {
  try { return (W.quality === 'low' || W.quality === 'ultra' || W.lowFps === true || (W.particleScale != null && W.particleScale <= 0.5)); } catch (e) { return false; }
}

/* ================================================================ 5) 지오메트리 헬퍼 (버텍스 컬러 병합) */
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

/* 들판 초원 짐승 — 둥근 몸통 + 긴 귀 2개 + 발 + 꼬리 (≈190삼각형) */
function buildMeadowGeo() {
  return mergeGeos([
    { geo: new THREE.DodecahedronGeometry(0.6, 0), y: 0.8, color: 0xf0f0f0 },
    { geo: new THREE.IcosahedronGeometry(0.4, 0), y: 1.42, color: 0xffffff },
    { geo: new THREE.ConeGeometry(0.13, 0.52, 5), x: -0.24, y: 1.95, rz: 0.16, color: 0xe4e4e4 },
    { geo: new THREE.ConeGeometry(0.13, 0.52, 5), x: 0.24, y: 1.95, rz: -0.16, color: 0xe4e4e4 },
    { geo: new THREE.BoxGeometry(0.36, 0.28, 0.18), z: 0.46, y: 0.84, color: 0xdadada },
    { geo: new THREE.BoxGeometry(0.26, 0.2, 0.34), x: -0.28, y: 0.1, z: 0.04, color: 0xc4c4c4 },
    { geo: new THREE.BoxGeometry(0.26, 0.2, 0.34), x: 0.28, y: 0.1, z: 0.04, color: 0xc4c4c4 },
    { geo: new THREE.IcosahedronGeometry(0.2, 0), z: -0.66, y: 0.86, color: 0xe8e8e8 }
  ]);
}
/* 숲 버섯 생물 — 버섯 갓 + 줄기 몸통 + 더듬이 + 팔/날개 + 발 (≈200삼각형) */
function buildForestGeo() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.4, 0.5, 0.8, 8), y: 0.5, color: 0xe8e4dc },
    { geo: new THREE.SphereGeometry(0.76, 10, 5, 0, TAU, 0, Math.PI * 0.5), y: 1.02, sy: 0.72, color: 0xffffff },
    { geo: new THREE.ConeGeometry(0.15, 0.44, 5), x: -0.36, y: 1.74, rz: 0.5, color: 0xe2e2e2 },
    { geo: new THREE.ConeGeometry(0.15, 0.44, 5), x: 0.36, y: 1.74, rz: -0.5, color: 0xe2e2e2 },
    { geo: new THREE.BoxGeometry(0.24, 0.2, 0.3), x: -0.25, y: 0.1, z: 0.04, color: 0xc2c2c2 },
    { geo: new THREE.BoxGeometry(0.24, 0.2, 0.3), x: 0.25, y: 0.1, z: 0.04, color: 0xc2c2c2 },
    { geo: new THREE.BoxGeometry(0.16, 0.5, 0.16), x: -0.62, y: 0.74, rz: 0.3, color: 0xd6d6d6 },
    { geo: new THREE.BoxGeometry(0.16, 0.5, 0.16), x: 0.62, y: 0.74, rz: -0.3, color: 0xd6d6d6 },
    { geo: new THREE.SphereGeometry(0.18, 6, 4), z: -0.48, y: 0.3, color: 0xdcdcdc }
  ]);
}
/* 연못 물방울 생물 — 물방울 몸통 + 꼭지 + 지느러미 + 꼬리 + 발 + 반짝 눈 (≈220삼각형) */
function buildPondGeo() {
  return mergeGeos([
    { geo: new THREE.IcosahedronGeometry(0.62, 1), y: 0.82, sy: 1.06, color: 0xf0f4f6 },
    { geo: new THREE.ConeGeometry(0.32, 0.5, 6), y: 1.72, color: 0xffffff },
    { geo: new THREE.ConeGeometry(0.24, 0.6, 4), x: -0.56, y: 0.74, rz: 1.15, color: 0xd6d6d6 },
    { geo: new THREE.ConeGeometry(0.24, 0.6, 4), x: 0.56, y: 0.74, rz: -1.15, color: 0xd6d6d6 },
    { geo: new THREE.BoxGeometry(0.34, 0.16, 0.4), z: -0.62, y: 0.3, color: 0xdedede },
    { geo: new THREE.BoxGeometry(0.22, 0.18, 0.3), x: -0.26, y: 0.1, z: 0.06, color: 0xbebebe },
    { geo: new THREE.BoxGeometry(0.22, 0.18, 0.3), x: 0.26, y: 0.1, z: 0.06, color: 0xbebebe },
    { geo: new THREE.SphereGeometry(0.13, 5, 3), x: -0.22, z: 0.56, y: 1.1, color: 0x9fd8ff },
    { geo: new THREE.SphereGeometry(0.13, 5, 3), x: 0.22, z: 0.56, y: 1.1, color: 0x9fd8ff }
  ]);
}
function buildGeoFor(zone) {
  if (zone === 'meadow') return buildMeadowGeo();
  if (zone === 'forest') return buildForestGeo();
  return buildPondGeo();
}

/* ================================================================ 6) 구역 몹 팩 빌드 (Lazy · 1회) */
var _dummy = null, _col = null;
function dummyOf() {
  if (!_dummy) { _dummy = new THREE.Object3D(); _col = new THREE.Color(); }
  return _dummy;
}
function colorOf() { dummyOf(); return _col; }

function findZoneGroup(Fd, groupName) {
  if (!Fd || !Fd.scene || !Fd.scene.children) return null;
  for (var i = 0; i < Fd.scene.children.length; i++) {
    var c = Fd.scene.children[i];
    if (c && c.name === groupName) return c;
  }
  return null;
}

function ensurePack(zone, Fd) {
  if (packs[zone]) return packs[zone];
  if (!THREE) return null;
  Fd = Fd || W.field;
  if (!Fd || !Fd.scene) return null;
  var zc = OUTER_ZONES[zone]; if (!zc) return null;
  var group = findZoneGroup(Fd, zc.groupName);
  if (!group) return null;
  var low = isLowSpec();
  var defs = planOuterMobs(zone, { low: low });
  if (!defs.length) return null;

  var geo = buildGeoFor(zone);
  var mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.0, flatShading: true,
    envMapIntensity: 0.35, emissive: 0x14100c, emissiveIntensity: 0.16
  });
  var mesh = new THREE.InstancedMesh(geo, mat, defs.length);
  mesh.name = 'v175' + zone + '_mobs';
  mesh.frustumCulled = false;
  mesh.castShadow = false; mesh.receiveShadow = false;
  try { if (THREE.DynamicDrawUsage && mesh.instanceMatrix && mesh.instanceMatrix.setUsage) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } catch (e) {}

  var dummy = dummyOf(), col = colorOf();
  var list = [], counts = {};
  for (var i = 0; i < defs.length; i++) {
    var d = defs[i], sp = SPECIES[d.src];
    var m = {
      id: zone + '-wild-' + i, idx: i, zone: zone, src: d.src, ko: d.ko, name: d.ko,
      hp: d.hp, maxHp: d.maxHp, x: d.x, z: d.z, y: groundAt(zone, d.x, d.z),
      homeX: d.homeX, homeZ: d.homeZ, tx: d.tx, tz: d.tz, waitT: d.waitT, phase: d.phase, ry: d.ry, roam: d.roam,
      size: d.size, spd: d.spd, color: d.color, hover: d.hover, hop: d.hop, bob: d.bob, freq: d.freq,
      active: true, dying: false, dieT: 0, dead: false, tamed: false, _v173Tamed: false,
      moving: false, picks: 0, traveled: 0
    };
    list.push(m);
    counts[d.src] = (counts[d.src] || 0) + 1;
    dummy.position.set(m.x, m.y, m.z); dummy.rotation.set(0, m.ry, 0); dummy.scale.setScalar(m.size);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    col.setHex(sp.color); try { if (col.convertSRGBToLinear) col.convertSRGBToLinear(); } catch (er) {}
    if (mesh.setColorAt) mesh.setColorAt(i, col);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  group.add(mesh);

  var verts = geo.attributes && geo.attributes.position ? geo.attributes.position.count : 0;
  var stats = {
    zone: zone, ko: zc.ko, groupName: zc.groupName, name: mesh.name,
    drawCalls: 1, instancedMeshes: 1, directMeshes: 0, instances: defs.length, mobs: defs.length, low: !!low,
    counts: counts, species: Object.keys(counts), vertices: verts, triangles: Math.round(verts / 3)
  };
  packs[zone] = { zone: zone, mesh: mesh, group: group, mobs: list, low: !!low, stats: stats, t: 0 };
  state.builds++;
  updateMobs(zone, 0, 0, 0);
  return packs[zone];
}

/* ================================================================ 7) 배회 · 바운스/부유 AI (프레임 1회 갱신) */
function pickTarget(m) {
  var seed = ((m.idx + 1) * 7919 + (m.picks++ + 1) * 104729 + (SEEDS[m.zone] & 0xffff)) >>> 0;
  var rnd = mulberry32(seed);
  for (var k = 0; k < 8; k++) {
    var ang = rnd() * TAU;
    var dist = 1.6 + rnd() * Math.max(0.4, m.roam - 1.6);
    var tx = m.homeX + Math.cos(ang) * dist, tz = m.homeZ + Math.sin(ang) * dist;
    if (zonePassable(m.zone, tx, tz, 0.6)) { m.tx = tx; m.tz = tz; return true; }
  }
  return false;
}

function updateMobs(zone, dt, px, pz) {
  var pack = packs[zone]; if (!pack) return;
  var mesh = pack.mesh, list = pack.mobs;
  dt = clamp(+dt || 0, 0, 0.1);
  pack.t += dt;
  var t = pack.t;
  var dummy = dummyOf();
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (m.dying) {
      m.dieT += dt;
      var k = clamp(1 - m.dieT / 0.8, 0, 1);
      m.y = groundAt(zone, m.x, m.z);
      if (m.dieT >= 0.8) {
        m.dying = false; m.active = false; m.dead = true;
      }
      dummy.position.set(m.x, m.y + 0.5 * (1 - k), m.z);
      dummy.rotation.set(0, m.ry + m.dieT * 9, 0);
      dummy.scale.setScalar(Math.max(0.0001, m.size * k));
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      continue;
    }
    if (!m.active) {
      dummy.position.set(m.x, -999, m.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      continue;
    }
    /* ---- 배회 AI: 홈 반경 5~10m, 부드러운 회전 ---- */
    if (m.moving) {
      var dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz);
      if (d < 0.22) {
        m.moving = false;
        m.waitT = 0.7 + (m.idx % 5) * 0.3 + m.roam * 0.05;
      } else {
        var step = Math.min(d, m.spd * dt);
        var nx = m.x + dx / d * step, nz = m.z + dz / d * step;
        if (!zonePassable(zone, nx, nz, 0.4)) {
          m.moving = false; m.waitT = 0.5;
        } else {
          m.x = nx; m.z = nz;
          m.ry = lerpAngle(m.ry, Math.atan2(dx, dz), Math.min(1, dt * 7));
          m.traveled += step;
        }
      }
    } else {
      m.waitT -= dt;
      if (m.waitT <= 0) {
        if (pickTarget(m)) m.moving = true;
        else m.waitT = 0.8;
      }
    }
    /* ---- 지형 착지 + 바운스/부유 ---- */
    m.y = groundAt(zone, m.x, m.z);
    var ph = t * m.freq + m.phase;
    var yOff = m.hover + (m.hop > 0 ? m.hop * Math.abs(Math.sin(ph)) : m.bob * Math.sin(ph));
    var sx = m.size, sy = m.size;
    if (m.hop > 0) {
      var hb = Math.abs(Math.sin(ph));
      sy = m.size * (0.94 + 0.12 * hb);
      sx = m.size * (1.04 - 0.06 * hb);
    }
    dummy.position.set(m.x, m.y + yOff, m.z);
    dummy.rotation.set(0, m.ry, 0);
    dummy.scale.set(sx, sy, sx);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function respawnMobs(zone) {
  var pack = packs[zone]; if (!pack) return 0;
  var revived = 0;
  for (var i = 0; i < pack.mobs.length; i++) {
    var m = pack.mobs[i];
    if (m.tamed || m._v173Tamed) { m.active = false; m.dying = false; m.dead = false; continue; }
    m.hp = m.maxHp; m.active = true; m.dying = false; m.dead = false; m.dieT = 0;
    m.x = m.homeX; m.z = m.homeZ; m.tx = m.homeX; m.tz = m.homeZ;
    m.moving = false; m.waitT = 0.3 + (m.idx % 4) * 0.35;
    revived++;
  }
  state.respawns++;
  updateMobs(zone, 0, 0, 0);
  return revived;
}

/* ================================================================ 8) 프레임 — 활성 구역 몹만 갱신 (이탈 시 자동 숨김) */
function outerFrame(dt) {
  var zone = currentOuterZone();
  if (!zone) { lastZone = null; return; }
  var Fd = W.field; if (!Fd || !Fd.scene) return;
  var entered = (zone !== lastZone) || pendingRespawn[zone];
  lastZone = zone;
  var fresh = !packs[zone];
  var pack = ensurePack(zone, Fd);
  if (!pack) return;
  if (entered) {
    pendingRespawn[zone] = false;
    if (!fresh) respawnMobs(zone);      /* 첫 빌드는 이미 전원 활성 — 재진입 때만 리스폰 */
  }
  var p = Fd.player || { x: 0, z: 0 };
  updateMobs(zone, dt, p.x, p.z);
  state.frames++;
}

/* ================================================================ 9) 테이밍 · 처치 — QuestTame 연동 */
function registerSpecies() {
  var qt = questTame(); if (!qt || !qt.MONSTER_SPECIES) return 0;
  var MS = qt.MONSTER_SPECIES, added = 0;
  for (var k in SPECIES) {
    if (!Object.prototype.hasOwnProperty.call(SPECIES, k)) continue;
    if (MS[k]) continue;                                   /* 기존 등록(blob/green_blob · big/bunny)은 유지 */
    var sp = SPECIES[k];
    MS[k] = { ko: sp.ko, pet: sp.pet, snack: sp.snack };
    added++;
  }
  if (added) state.speciesAdded += added;
  return added;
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
  if (!zone) zone = currentOuterZone();
  if (!zone || !packs[zone]) return null;
  var Fd = W.field, p = Fd && Fd.player; if (!p) return null;
  var qt = questTame(); if (!qt || typeof qt.canTame !== 'function') return null;
  var list = packs[zone].mobs, best = null, bd = 1e9;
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
  if (!zone) zone = currentOuterZone();
  var near = canTameNearest(zone);
  if (!near) return { ok: false, reason: 'none' };
  var qt = questTame(); if (!qt || typeof qt.tryTame !== 'function') return { ok: false, reason: 'noQuestTame' };
  var sp = near.check.species || {};
  var snackId = opts.snackId || sp.snack || null;
  var res = null;
  try { res = qt.tryTame(near.mob, { snackId: snackId, rng: opts.rng, force: opts.force, free: opts.free, rareSnack: opts.rareSnack }); } catch (e) { res = { ok: false, reason: 'error' }; }
  if (res && res.reason === 'noSnack') toast('포획 간식이 부족해요 — 퀘스트·상점에서 모아 보세요', 'warn');
  if (res && res.ok) { near.mob._v173Tamed = true; near.mob.tamed = true; near.mob.active = false; state.tames++; }
  else if (res && res.reason === 'escaped') state.tamesFail++;
  return res;
}

function defeatMob(mobOrIdx) {
  var m = null, z;
  if (typeof mobOrIdx === 'number') {
    var az = currentOuterZone();
    if (az && packs[az]) m = packs[az].mobs[mobOrIdx] || null;
  } else if (mobOrIdx && mobOrIdx.zone && packs[mobOrIdx.zone]) {
    var list = packs[mobOrIdx.zone].mobs;
    if (mobOrIdx.idx != null && list[mobOrIdx.idx] === mobOrIdx) m = mobOrIdx;
    else for (var i = 0; i < list.length; i++) if (list[i] === mobOrIdx) { m = list[i]; break; }
  } else if (mobOrIdx) {
    for (z in packs) {
      if (!packs[z]) continue;
      var l2 = packs[z].mobs;
      for (var k = 0; k < l2.length; k++) if (l2[k] === mobOrIdx) { m = l2[k]; break; }
      if (m) break;
    }
  }
  if (!m || !m.active || m.dying || m.tamed || m._v173Tamed) return { ok: false, reason: 'noMob' };
  m.hp = 0; m.dying = true; m.dieT = 0; m.moving = false;
  state.kills++;
  var qt = questTame(); var res = null;
  try { res = (qt && typeof qt.notify === 'function') ? qt.notify('wildKill', 1, { src: m.src }) : null; } catch (e) {}
  return { ok: true, src: m.src, ko: m.ko, zone: m.zone, notify: res ? { changed: (res.changed || []).length, questId: res.questId || null } : null };
}

/* ================================================================ 10) 런타임 훅 (v174 래퍼 위에 겹쳐 래핑) */
function wrapOnce(obj, key, flag, wrap) {
  if (!obj || typeof obj[key] !== 'function' || HOOKED[flag]) return false;
  HOOKED[flag] = true;
  var orig = obj[key];
  var wrapped = wrap(orig);
  wrapped.__v175om = true; wrapped.__v175omOrig = orig;
  obj[key] = wrapped;
  return true;
}

function hookEnterZone() {
  return wrapOnce(Z, 'enterZone', 'enterZone', function (orig) {
    return function (id, opts) {
      var r = orig.apply(this, arguments);
      try {
        if (r && r.ok) {
          var zid = normOuterId(r.id || id);
          if (zid && OUTER_ZONES[zid]) { pendingRespawn[zid] = true; lastZone = null; }
        }
      } catch (e) {}
      return r;
    };
  });
}

function hookUpdate() {
  return wrapOnce(W, 'updateField', 'update', function (orig) {
    return function (dt) {
      var r = orig.apply(this, arguments);
      try {
        var qtLazy = questTame();
        if (qtLazy && qtLazy.MONSTER_SPECIES && !qtLazy.MONSTER_SPECIES['blob/little_turtle']) registerSpecies();
        if (!HOOKED.tameBadge) hookTameBadge();
        var am = (root.CPL && root.CPL.ActiveMode) || D.ActiveMode;
        if (am && typeof am.isMainWorldPaused === 'function' && am.isMainWorldPaused()) return r;
        var app = D.app || {};
        if (app.mode && app.mode !== 'field') return r;
        outerFrame(+dt || 0.016);
      } catch (e) { state.errors++; state.lastError = String(e && e.stack || e); }
      return r;
    };
  });
}

function hookFindContext() {
  return wrapOnce(W, 'findContext', 'find', function (orig) {
    return function () {
      var r = orig.apply(this, arguments);
      var zone = currentOuterZone();
      if (zone && !r) {
        var near = canTameNearest(zone);
        if (near) {
          var ctx = { type: 'v175tame', zone: zone, name: '테이밍 시도 · ' + near.mob.ko, d: near.dist, mob: near.mob };
          try { if (W.field) W.field.ctx = ctx; } catch (e) {}
          return ctx;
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
    var ic = (UI && typeof UI.icon === 'function') ? UI.icon('paw') : '';
    btn.innerHTML = ic + '<span id="ctxLabel">' + escHtml(txt) + '</span>';
    btn.classList.remove('bounce'); void btn.offsetWidth; btn.classList.add('bounce');
  }
  btn.classList.add('show');
}

function hookContextLabel() {
  var UI = D.UI; if (!UI || typeof UI.updateContextLabel !== 'function' || HOOKED.ctx) return false;
  HOOKED.ctx = true;
  var orig = UI.updateContextLabel;
  var wrapped = function () {
    if (D.app && D.app.mode === 'field' && doc) {
      try {
        if (currentOuterZone()) {
          var ctx = W.findContext ? W.findContext() : null;
          if (ctx && ctx.type === 'v175tame') {
            var btn = doc.getElementById('btnContext');
            if (btn) { renderContextButton(btn, ctx, UI); return; }
          }
        }
      } catch (e) { state.errors++; }
    }
    return orig.apply(this, arguments);
  };
  wrapped.__v175om = true; wrapped.__v175omOrig = orig;
  UI.updateContextLabel = wrapped;
  return true;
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
      var zone = currentOuterZone();
      if (zone && pool && packs[zone]) {
        var list = packs[zone].mobs;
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
  wrapped.__v175om = true; wrapped.__v175omOrig = orig;
  qt.updateTameBadge = wrapped;
  return true;
}

/* ---- 컨텍스트 상호작용: 포인터/탭 · E 키 ---- */
function getCtx() {
  var Fd = W.field;
  try { return (W.findContext && W.findContext()) || (Fd && Fd.ctx) || null; } catch (e) { return null; }
}
function stopEv(e) {
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  }
}
function interactFromContext(e) {
  var zone = currentOuterZone(); if (!zone) return false;
  var mode = D.app && D.app.mode;
  if (mode !== 'field') return false;
  var ctx = getCtx();
  if (!ctx || ctx.type !== 'v175tame') return false;
  stopEv(e);
  tryTameNearest(zone);
  return true;
}
function hookEvents() {
  if (HOOKED.events || !doc || !doc.addEventListener) return false;
  HOOKED.events = true;
  doc.addEventListener('pointerdown', function (e) {
    if (!currentOuterZone()) return;
    var t = e && e.target; if (!t || !t.closest) return;
    if (!t.closest('#btnContext')) return;
    interactFromContext(e);
  }, true);
  try {
    root.addEventListener('keydown', function (e) {
      if (!currentOuterZone()) return;
      if (!e || (e.code !== 'KeyE' && e.key !== 'e' && e.key !== 'E')) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      interactFromContext(e);
    }, true);
  } catch (er) {}
  return true;
}

/* ================================================================ 11) 설치 · 공개 API */
function install() {
  try { registerSpecies(); } catch (e) { state.hookErrors++; }
  try { hookEnterZone(); } catch (e) { state.hookErrors++; }
  try { hookUpdate(); } catch (e) { state.hookErrors++; }
  try { hookFindContext(); } catch (e) { state.hookErrors++; }
  try { hookContextLabel(); } catch (e) { state.hookErrors++; }
  try { hookTameBadge(); } catch (e) { state.hookErrors++; }
  try { hookEvents(); } catch (e) { state.hookErrors++; }
  HOOKED.install = true;
  return state.hookErrors === 0;
}

function mobsOf(zone) { return packs[zone] ? packs[zone].mobs : []; }
function mobsStats(zone) { return packs[zone] ? JSON.parse(JSON.stringify(packs[zone].stats)) : null; }
function stateInfo() {
  return {
    version: VERSION, name: NAME, module: MODULE,
    active: currentOuterZone(), lastZone: lastZone,
    built: { meadow: !!packs.meadow, forest: !!packs.forest, pond: !!packs.pond },
    mobs: { meadow: packs.meadow ? packs.meadow.mobs.length : 0, forest: packs.forest ? packs.forest.mobs.length : 0, pond: packs.pond ? packs.pond.mobs.length : 0 },
    stats: { meadow: mobsStats('meadow'), forest: mobsStats('forest'), pond: mobsStats('pond') },
    frames: state.frames, builds: state.builds, respawns: state.respawns,
    errors: state.errors, hookErrors: state.hookErrors, lastError: state.lastError || null,
    tames: state.tames, tamesFail: state.tamesFail, kills: state.kills, speciesAdded: state.speciesAdded,
    hooked: { update: HOOKED.update, enterZone: HOOKED.enterZone, find: HOOKED.find, ctx: HOOKED.ctx, events: HOOKED.events, tameBadge: HOOKED.tameBadge }
  };
}

var API = {
  version: VERSION, name: NAME, module: MODULE,
  OUTER_ZONES: OUTER_ZONES, SPECIES: SPECIES, ROSTER: ROSTER, ROSTER_LOW: ROSTER_LOW,
  planOuterMobs: planOuterMobs, zonePassable: zonePassable, groundAt: groundAt,
  mobsOf: mobsOf, zoneMobs: mobsOf,
  meadowMobs: function () { return mobsOf('meadow'); }, forestMobs: function () { return mobsOf('forest'); }, pondMobs: function () { return mobsOf('pond'); },
  mobsStats: mobsStats,
  meadowMobsStats: function () { return mobsStats('meadow'); }, forestMobsStats: function () { return mobsStats('forest'); }, pondMobsStats: function () { return mobsStats('pond'); },
  canTameNearest: canTameNearest, tryTameNearest: tryTameNearest, defeatMob: defeatMob, interactFromContext: interactFromContext,
  registerSpecies: registerSpecies, install: install, state: stateInfo
};

D.OuterMobs = API;
D.V175OuterMobs = API;
try { root.V175OuterMobs = API; } catch (e) {}
try { if (D.D && D.D !== D) D.D.OuterMobs = API; } catch (e) {}
if (typeof module !== 'undefined' && module.exports) { try { module.exports = API; } catch (e) {} }

/* 즉시 설치 + DOM 준비 시 재시도(멱등) */
try { install(); } catch (e) { state.hookErrors++; }
try {
  if (doc && doc.readyState === 'loading' && doc.addEventListener) doc.addEventListener('DOMContentLoaded', function () { try { install(); } catch (e) {} });
  else if (doc) { try { install(); } catch (e) {} }
} catch (e) {}

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
