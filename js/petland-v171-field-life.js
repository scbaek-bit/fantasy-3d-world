/* ============================================================================
   🌿 팡팡 펫 월드 — js/petland-v171-field-life.js · v171 병렬 4
   실기기 제보 44581 (?v=171) "들판에 왜 아무것도 없고 몹도 거의 없어"
   ────────────────────────────────────────────────────────────────────────────
   원인
     ① v161 초대형 마을(r 49m) + v170(#44506) 마을 안 큰나무 정리로 world.js 수목·관목·열매나무의
        MEADOW(30,-26)·FOREST(-36,-34) 군락이 inVillageTreeZone(r<49) 필터에 대량 제외됐고,
        남은 ±59m 난수 배치도 성겨 r 59~100m 외곽 들판은 사실상 맨잔디였다.
     ② 몬스터는 15개 캠프(3~4마리)가 r57~97m 원형으로 60m 간격 — 1차 링 캠프 6곳이 마을 밖으로
        이전(#44184)된 뒤로 마을 출구 근처엔 캠프가 거의 없고, 몹은 제자리 4m 배회 + 전멸 후 45초+30m
        리필이라 들판에 들어서면 시야 12~34m 안에 몹이 0~3마리뿐이었다.
     ③ "소가 기다려!" = 야생 펫 '소'(cow, petland-data.js ko:'소') — 요정 안내(fairyLine)의
        wild 목적지 문구 `이름 + '가 기다려!'`(받침 무시)라 '소가 기다려!'로 보였던 것.
   하는 일
     ① 외곽 들판(마을 밖 r 52~97.5m)에 저비용 InstancedMesh 프롭 18콜 + KayKit 랜드마크 클론 16개:
        들꽃 무리·풀숲·관목·작은/큰 바위 클러스터·작은 언덕·나무 울타리·이정표·들판 가장자리 나무·
        작은 캠프파이어·상자·나무 수레·무너진 기둥 — 이동 동선(길·캠프·랜드마크) 비움, 낮은 소품은
        v170 점프 넘기(h ≤ 1.1m) 호환, 나무·큰 바위는 충돌 등록.
        + r 101~122m 수평선 실루엣 나무(충돌 없음)로 먼 지평선까지 채움. 저사양 55% 캡·그림자 절감.
     ② 들판 몹 밀도 복구 — '떠도는 무리' 3무리(4+4+3=11마리, 모바일 상한 12):
        들판에 있을 때 플레이어 시야 12~34m 안에 무리 2~3개가 항상 활성. 마을 안에서는 0(전부 내림).
        처치된 무리원은 6초 뒤 리필(기존 캠프 45초+30m 대기와 별개), 플레이어가 22m 이동하거나
        모든 무리가 44m 밖으로 벗어나면 추격 중이 아닌 무리만 재배치. 기존 캠프·전투 로직은 그대로.
     ③ fairyLine 래핑 — 야생 펫 목적지는 '야생 소가 기다려!'처럼 받침에 맞는 조사(이/가)와
        '야생' 표기로 자연스럽게 정리.
   공개 API — window.FieldLife (CPL.FieldLife · W.fieldLife)
     순수: version · SAFE_R · PACK_CAP · PACK_MAX_MOBS · PACK_SIZES · PACK_NEAR/FAR · PACK_VIEW_R ·
           planOuterField(opt) · planPacks(px,pz,opt) · packInView(packs,px,pz,lo,hi) ·
           subjectParticle(word) · naturalWildLine(line, guide) · isReserved(x,z,kind)
     실행: install() · buildOuterField(scene, Fd, opt) · packTick(dt) · packState() · state() · forceReplan()
   ============================================================================ */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  var W = D.W || (D.W = {});
  var VERSION = 171;
  if (W.fieldLife && W.fieldLife.version === VERSION) return;
  var THREE = (typeof window !== 'undefined' && window.THREE) || null;
  var TAU = Math.PI * 2;

  /* ================================================================ 정적 지오메트리 (petland-world · wild-v93 · safetzone 실측) */
  var SAFE_R = 49;              /* 마을 안전 반경 (v161) */
  var FIELD_MIN_R = 52.0;       /* 들판 프롭 시작 반경 — 울타리(47.2) 밖 5m 완충 */
  var BOUND = 97.5;             /* 플레이 가능 외곽 (WORLD_BOUND 100) */
  var PACK_CAP = 3;             /* 동시 활성 무리 수 (모바일 상한) */
  var PACK_SIZES = [4, 4, 3];   /* 2~3무리 × 3~4마리 = 11마리 (상한 12) */
  var PACK_MAX_MOBS = 12;
  var PACK_NEAR = 12, PACK_FAR = 34, PACK_VIEW_R = 44;
  var PACK_REPOS_DIST = 22;     /* 플레이어가 이만큼 이동하면 재계획 */
  var PACK_REFILL_T = 6;        /* 처치된 무리원 리필(초) */

  var CAMP_ANCHORS = [
    { x: 10, z: -62 }, { x: 56, z: 16 }, { x: -56, z: -12 }, { x: 8, z: 57 }, { x: -38, z: -52 }, { x: 44, z: -40 },
    { x: -88, z: -70 }, { x: -93, z: -38 }, { x: -56, z: -90 }, { x: 72, z: -52 }, { x: 88, z: -30 },
    { x: 0, z: -68 }, { x: -18, z: -86 }, { x: 18, z: -86 }, { x: 46, z: -79.5 }
  ];
  var CHESTS = [[-88, -66], [-90, -34], [70, -56], [0, -70], [-56, -86], [86, -34], [42.5, -70.5]];
  var CAGES = [[-88, -56], [-84, -48], [-60, 50], [62, -40], [20, -72], [-34, 44]];
  var RAID_SPOTS = [[0, -55], [30, -46], [-55, 0], [-8, 54], [25, -50], [-36, -42]];
  var LAKE = { x: -66, z: 56, r: 14.8 };
  var SNOW = { x: 46, z: -74, r: 18.6 };
  var HILL = { x: 74, z: -56, r: 19.5 };
  var CITADEL = { x: 0, z: -84, r: 15 };
  var DEEPFOREST = { x: -72, z: -62, r: 43 };
  var ROADS = [
    [[0, -46], [0, -82]], [[-42, -42], [-62, -54]], [[-62, -54], [-86, -68]], [[-86, -68], [-90, -38]],
    [[32, -28], [70, -54]], [[-36, 28], [-62, 52]], [[0, -40], [-18, -80]], [[0, -40], [18, -80]]
  ];
  /* 랜드마크 자리 (외곽 6곳) — 캠프·상자·길·명소와 겹치지 않게 손으로 확정 */
  var SITES = [
    { id: 'A', x: 26, z: -58, fire: true },
    { id: 'B', x: 62, z: -4, fire: true },
    { id: 'C', x: -58, z: 22, fire: true },
    { id: 'D', x: 10, z: 68, fire: false },
    { id: 'E', x: 60, z: 44, fire: false },
    { id: 'F', x: -38, z: 58, fire: true }
  ];
  /* 나무 울타리 조각 6줄 — 각 랜드마크 옆 (길·캠프 우회) */
  var FENCE_LINES = [
    [[20.0, -63.0], [31.0, -61.5]],
    [[57.0, -9.8], [67.0, -8.2]],
    [[-63.5, 16.5], [-54.5, 15.5]],
    [[2.0, 65.5], [15.0, 65.0]],
    [[54.0, 49.0], [65.0, 51.0]],
    [[-44.0, 53.0], [-33.0, 52.0]]
  ];
  /* 이정표 6개 — 길가 2.7m 옆 */
  var SIGNS = [
    { x: 2.8, z: -58.5, ry: 0.25 },
    { x: 51.5, z: -38.1, ry: -0.55 },
    { x: -1.8, z: 52.8, ry: 3.05 },
    { x: -53.4, z: -45.7, ry: 0.7 },
    { x: -46.2, z: 41.1, ry: 2.3 },
    { x: 10.1, z: -69.1, ry: -1.1 }
  ];
  /* KayKit 기존 팩(W.ASSETS.kk) 랜드마크 프롭 클론 — 파일당 1메시(1드로우콜) */
  var LANDMARK_CLONES = [
    { key: 'crate_a_big', x: 27.7, z: -58.9, h: 0.86, ry: 0.5, r: 0.6, hh: 0.95, kind: 'crate' },
    { key: 'crates_stacked', x: 28.7, z: -57.4, h: 1.0, ry: 1.15, r: 0.72, hh: 1.0, kind: 'crate' },
    { key: 'wheelbarrow', x: 63.4, z: -5.2, h: 0.9, ry: 2.0, r: 0.62, hh: 0.95, kind: 'prop' },
    { key: 'barrel_large', x: 60.6, z: -5.4, h: 1.0, ry: 0.3, r: 0.48, hh: 1.0, kind: 'barrel' },
    { key: 'pillar', x: -56.4, z: 23.6, h: 2.6, ry: 0.4, tilt: 0.30, r: 0.45, hh: 9, kind: 'column' },
    { key: 'crate_a_big', x: -59.6, z: 23.4, h: 0.85, ry: 2.1, r: 0.6, hh: 0.95, kind: 'crate' },
    { key: 'wheelbarrow', x: 11.6, z: 67.1, h: 0.9, ry: 1.2, r: 0.62, hh: 0.95, kind: 'prop' },
    { key: 'crate_a_big', x: 8.5, z: 67.6, h: 0.85, ry: 2.3, r: 0.6, hh: 0.95, kind: 'crate' },
    { key: 'sack', x: 12.4, z: 68.5, h: 0.7, ry: 0.4, r: 0.36, hh: 0.7, kind: 'sack' },
    { key: 'pillar', x: 61.7, z: 45.5, h: 2.8, ry: 0.7, tilt: 0.34, r: 0.45, hh: 9, kind: 'column' },
    { key: 'column', x: 58.5, z: 42.8, h: 2.4, ry: 0.2, tilt: -0.22, r: 0.42, hh: 9, kind: 'column' },
    { key: 'rubble_large', x: 59.4, z: 45.7, h: 0.7, ry: 1.0, r: 0.85, hh: 0.9, kind: 'rubble' },
    { key: 'pillar_decorated', x: -36.6, z: 59.6, h: 2.7, ry: 0.6, tilt: 0.24, r: 0.45, hh: 9, kind: 'column' },
    { key: 'crate_a_big', x: -39.5, z: 59.4, h: 0.8, ry: 1.8, r: 0.6, hh: 0.95, kind: 'crate' },
    { key: 'hills_a_trees', x: 76, z: 26, h: 5.0, ry: 0.5, r: 2.3, hh: 9, kind: 'rock' },
    { key: 'hills_a_trees', x: -78, z: 6, h: 4.6, ry: 2.1, r: 2.2, hh: 9, kind: 'rock' }
  ];
  var SITE_CLEAR = SITES.concat([{ id: 'G', x: 76, z: 26 }, { id: 'H', x: -78, z: 6 }]);

  /* 떠도는 무리 — 3무리 다른 로스터(Quaternius Ultimate Monsters, v146 금지 목록 제외) */
  var PACK_ROLES = [
    ['warrior', 'rogue', 'archer', 'rogue'],
    ['warrior', 'rogue', 'archer', 'rogue'],
    ['warrior', 'rogue', 'archer']
  ];
  var PACK_ROSTER = [
    { name: 'meadow', warrior: 'big/bunny', rogue: 'blob/cactoro', archer: 'flying/armabee_evolved' },
    { name: 'patrol', warrior: 'big/cactoro', rogue: 'blob/green_spiky_blob', archer: 'flying/ghost_skull' },
    { name: 'forest', warrior: 'big/frog', rogue: 'blob/alien', archer: 'flying/ghost' }
  ];

  /* ================================================================ 순수 헬퍼 */
  function rngOf(seed) {
    var s = (seed >>> 0) || 0x9e3779b9;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function distSeg(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    var t = l2 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0;
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hslHex(h, s, l) {
    function hue2rgb(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
    var r, g, b;
    if (s === 0) { r = g = b = l; }
    else { var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = hue2rgb(p, q, h + 1 / 3); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h - 1 / 3); }
    return (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255);
  }
  /* 한글 받침 판정 — 주격 조사 이/가 */
  function subjectParticle(word) {
    var s = String(word || '').replace(/\s+/g, '');
    if (!s) return '가';
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return '가';
    return ((c - 0xAC00) % 28) > 0 ? '이' : '가';
  }
  /* 요정 안내 문구 — 야생 펫 목적지의 '소가 기다려!' 류를 '야생 소가 기다려!' 로 자연스럽게 */
  function naturalWildLine(line, guide) {
    if (!line || !guide || guide.kind !== 'wild') return line;
    var name = String(guide.ko || '').replace(' (야생)', '').trim();
    if (!name) return line;
    if (line !== name + '가 기다려!') return line;
    return '야생 ' + name + subjectParticle(name) + ' 기다려!';
  }

  /* ================================================================ 외곽 들판 프롭 배치 가능 판정 (순수) */
  function nearSite(x, z, r) {
    for (var i = 0; i < SITE_CLEAR.length; i++) if (Math.hypot(x - SITE_CLEAR[i].x, z - SITE_CLEAR[i].z) < r) return true;
    return false;
  }
  function isReserved(x, z, kind) {
    var small = kind === 'small';
    if (Math.abs(x) > BOUND || Math.abs(z) > BOUND) return true;
    var r = Math.hypot(x, z);
    if (r < (small ? 51.0 : FIELD_MIN_R)) return true;
    if (Math.hypot(x - SNOW.x, z - SNOW.z) < SNOW.r) return true;
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r) return true;
    if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r) return true;
    if (Math.hypot(x - CITADEL.x, z - CITADEL.z) < CITADEL.r) return true;
    if (kind === 'tree') {
      if (Math.abs(x) < 11.5 && z < -13 && z > -92) return true;          /* 성채 시야 회랑 (world.js 와 동일) */
      if (Math.hypot(x - DEEPFOREST.x, z - DEEPFOREST.z) < DEEPFOREST.r) return true;  /* 깊은 숲 기존 96그루 */
    }
    var i;
    for (i = 0; i < CAMP_ANCHORS.length; i++) if (Math.hypot(x - CAMP_ANCHORS[i].x, z - CAMP_ANCHORS[i].z) < (small ? 3.6 : 7.0)) return true;
    for (i = 0; i < CHESTS.length; i++) if (Math.hypot(x - CHESTS[i][0], z - CHESTS[i][1]) < 3.2) return true;
    for (i = 0; i < CAGES.length; i++) if (Math.hypot(x - CAGES[i][0], z - CAGES[i][1]) < 3.2) return true;
    if (!small) for (i = 0; i < RAID_SPOTS.length; i++) if (Math.hypot(x - RAID_SPOTS[i][0], z - RAID_SPOTS[i][1]) < 4.2) return true;
    if (nearSite(x, z, small ? 1.9 : 3.4)) return true;
    var rp = small ? 1.1 : 2.6;
    for (i = 0; i < ROADS.length; i++) if (distSeg(x, z, ROADS[i][0][0], ROADS[i][0][1], ROADS[i][1][0], ROADS[i][1][1]) < rp) return true;
    return false;
  }

  /* ================================================================ 순수: 외곽 들판 프롭 계획 */
  function planOuterField(opt) {
    opt = opt || {};
    var low = !!opt.low;
    var k = low ? 0.55 : 1;
    var rng = rngOf(opt.seed != null ? (opt.seed >>> 0) : 0x171F1E1D);
    function N(n) { return Math.max(1, Math.round(n * k)); }
    var out = {
      pine: [], broad: [], farPine: [], farBroad: [], bush: [], grass: [], flower: [], flowerStem: [],
      rockS: [], rockB: [], mound: [], fencePosts: [], fenceRails: [], signPost: [], signBoard: [],
      fireStone: [], fireLog: [], fireFlame: [], landmark: LANDMARK_CLONES.slice()
    };
    function randRing(r0, r1) { var a = rng() * TAU, r = r0 + (r1 - r0) * Math.sqrt(rng()); return { x: Math.cos(a) * r, z: Math.sin(a) * r }; }
    function randBox() { return { x: (rng() * 2 - 1) * BOUND, z: (rng() * 2 - 1) * BOUND }; }
    function genMix(pRing, r0, r1) { return function () { return rng() < pRing ? randRing(r0, r1) : randBox(); }; }
    function place(list, n, gen, kind, spacing, make) {
      var made = 0, tries = 0, maxT = n * 40 + 60;
      while (made < n && tries++ < maxT) {
        var p = gen(); if (!p) continue;
        if (isReserved(p.x, p.z, kind)) continue;
        if (spacing && list.some(function (q) { return Math.hypot(q.x - p.x, q.z - p.z) < spacing; })) continue;
        var it = make(p.x, p.z); if (!it) continue;
        it.x = p.x; it.z = p.z; list.push(it); made++;
      }
      return made;
    }
    var treeAll = [];
    function addTree(listNear, x, z, s0, kindSel, far) {
      var kind = kindSel || (rng() < 0.56 ? 'pine' : 'broad');
      var s = s0 != null ? s0 : (0.85 + rng() * 0.75);
      var it = { x: x, z: z, s: s, sy: 0.92 + rng() * 0.5, ry: rng() * TAU };
      var near = kind === 'pine' ? out.pine : out.broad;
      var farArr = kind === 'pine' ? out.farPine : out.farBroad;
      if (far) farArr.push(it); else near.push(it);
      if (!far) treeAll.push([x, z]);
      return it;
    }
    function tryTrees(n, gen, spacing, kindSel, sMin, sMax) {
      var made = 0, tries = 0, maxT = n * 40 + 80;
      while (made < n && tries++ < maxT) {
        var p = gen(); if (!p) continue;
        if (isReserved(p.x, p.z, 'tree')) continue;
        if (treeAll.some(function (q) { return Math.hypot(q[0] - p.x, q[1] - p.z) < spacing; })) continue;
        addTree(out, p.x, p.z, sMin + rng() * (sMax - sMin), kindSel, false);
        made++;
      }
      return made;
    }
    /* ① 나무 — 들판 가장자리(52.6~60.5) · 산개 · 외곽 숲띠(83~96.5) · 군락 6곳 */
    tryTrees(N(34), function () { return randRing(52.6, 60.5); }, 3.2, null, 0.9, 1.4);
    tryTrees(N(72), genMix(0.30, 52, 72), 4.0, null, 0.85, 1.5);
    tryTrees(N(64), function () { return randRing(83, 96.5); }, 3.3, null, 1.0, 1.7);
    (function groves() {
      var made = 0, guard = 0;
      while (made < 6 && guard++ < 80) {
        var c = rng() < 0.5 ? randRing(56, 90) : randBox();
        if (Math.hypot(c.x, c.z) < 55 || isReserved(c.x, c.z, 'tree')) continue;
        var placed = 0;
        for (var j = 0; j < 5; j++) {
          var a = rng() * TAU, d = rng() * 3.4, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
          if (isReserved(x, z, 'tree')) continue;
          if (treeAll.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 2.2; })) continue;
          addTree(out, x, z, 0.95 + rng() * 0.6, null, false); placed++;
        }
        if (placed >= 3) made++;
      }
    })();
    /* ② 수평선 실루엣 나무 (r 101~122 · 충돌 없음) */
    (function farRing() {
      var far = [], n = N(76), made = 0, tries = 0, maxT = n * 26 + 60;
      while (made < n && tries++ < maxT) {
        var a = rng() * TAU, r = 101 + rng() * 21;
        var x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.abs(x) > 124 || Math.abs(z) > 124) continue;
        if (far.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 4.6; })) continue;
        far.push([x, z]); addTree(out, x, z, 1.0 + rng() * 0.8, rng() < 0.58 ? 'pine' : 'broad', true); made++;
      }
    })();
    /* ③ 풀숲 · 들꽃 무리 · 관목 */
    place(out.grass, N(1400), genMix(0.56, 51.4, 71), 'small', 0, function () {
      return { s: 0.75 + rng() * 0.85, sy: 0.8 + rng() * 0.8, ry: rng() * TAU, col: hslHex(0.26 + rng() * 0.065, 0.44 + rng() * 0.16, 0.30 + rng() * 0.13) };
    });
    var flowerPal = [0xff7fa8, 0xffe066, 0x8fd3ff, 0xffa25c, 0xffffff, 0xc8a2ff, 0xff5f8a, 0xffb347];
    var fClusters = [];
    place(fClusters, N(150), genMix(0.52, 51.4, 70), 'small', 2.3, function (x, z) {
      var n = 3 + Math.floor(rng() * 2), c0 = flowerPal[(rng() * flowerPal.length) | 0], c1 = flowerPal[(rng() * flowerPal.length) | 0];
      for (var j = 0; j < n; j++) {
        var a = rng() * TAU, d = 0.12 + rng() * 0.42, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d;
        if (isReserved(bx, bz, 'small')) continue;
        out.flower.push({ x: bx, z: bz, y: 0.26 + rng() * 0.14, s: 0.72 + rng() * 0.55, col: (j % 2 ? c1 : c0) });
      }
      return { n: n };
    });
    out.flowerStem = out.flower.map(function (f) { return { x: f.x, y: 0, z: f.z, s: f.s }; });
    place(out.bush, N(250), genMix(0.5, 51.6, 70), 'small', 1.9, function (x, z) {
      if (treeAll.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 1.1; })) return null;
      return { s: 0.7 + rng() * 0.75, sy: 0.8 + rng() * 0.4, ry: rng() * TAU, col: hslHex(0.30 + rng() * 0.09, 0.46 + rng() * 0.16, 0.20 + rng() * 0.09) };
    });
    /* ④ 바위 — 큰 바위 클러스터 + 작은 돌 */
    place(out.rockB, N(30), genMix(0.35, 52, 78), 'big', 6.5, function () {
      return { s: 0.95 + rng() * 0.85, sy: 0.72 + rng() * 0.35, ry: rng() * TAU, rx: (rng() - 0.5) * 0.5, rz: (rng() - 0.5) * 0.5, col: hslHex(0.60 + rng() * 0.04, 0.05 + rng() * 0.06, 0.46 + rng() * 0.16) };
    });
    place(out.rockS, N(105), genMix(0.4, 51.6, 74), 'small', 2.4, function () {
      return { s: 0.32 + rng() * 0.42, sy: 0.7 + rng() * 0.3, ry: rng() * TAU, rx: (rng() - 0.5) * 0.4, rz: (rng() - 0.5) * 0.4, col: hslHex(0.60, 0.05 + rng() * 0.05, 0.5 + rng() * 0.14) };
    });
    out.rockB.forEach(function (b) {
      var cnt = 2 + Math.floor(rng() * 2);
      for (var j = 0; j < cnt; j++) {
        var a = rng() * TAU, d = 1.0 + rng() * 0.9, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
        if (isReserved(x, z, 'small')) continue;
        out.rockS.push({ x: x, z: z, s: 0.28 + rng() * 0.3, sy: 0.7 + rng() * 0.3, ry: rng() * TAU, col: hslHex(0.60, 0.06, 0.5 + rng() * 0.14) });
      }
    });
    /* ⑤ 작은 언덕 둔덕 */
    place(out.mound, N(13), genMix(0.4, 52, 82), 'big', 13, function () {
      return { s: 1, sx: 3.6 + rng() * 2.4, sz: 3.0 + rng() * 2.0, sy: 0.45 + rng() * 0.45, ry: rng() * TAU, col: hslHex(0.27 + rng() * 0.04, 0.42 + rng() * 0.12, 0.42 + rng() * 0.10) };
    });
    /* ⑥ 나무 울타리 조각 6줄 */
    FENCE_LINES.forEach(function (seg) {
      var ax = seg[0][0], az = seg[0][1], bx = seg[1][0], bz = seg[1][1];
      var len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 1.05)), prev = null;
      for (var i = 0; i <= n; i++) {
        var u = i / n, px = ax + (bx - ax) * u, pz = az + (bz - az) * u;
        if (isReserved(px, pz, 'big') || nearSite(px, pz, 2.0)) { prev = null; continue; }
        out.fencePosts.push({ x: px, z: pz, s: 1, ry: (rng() - 0.5) * 0.2, sy: 0.94 + rng() * 0.12 });
        if (prev) {
          var mx = (px + prev[0]) / 2, mz = (pz + prev[1]) / 2, dl = Math.hypot(px - prev[0], pz - prev[1]), ang = Math.atan2(px - prev[0], pz - prev[1]);
          out.fenceRails.push({ x: mx, y: 0.68, z: mz, ry: ang, sz: dl, s: 1 });
          out.fenceRails.push({ x: mx, y: 0.38, z: mz, ry: ang, sz: dl, s: 1 });
        }
        prev = [px, pz];
      }
    });
    /* ⑦ 이정표 6개 */
    SIGNS.forEach(function (sg) {
      if (isReserved(sg.x, sg.z, 'deco')) return;
      out.signPost.push({ x: sg.x, z: sg.z, s: 1 });
      out.signBoard.push({ x: sg.x, y: 1.42, z: sg.z, ry: sg.ry, s: 1 });
    });
    /* ⑧ 캠프파이어 4곳 (랜드마크 사이트 A·B·C·F) */
    SITES.forEach(function (st) {
      if (!st.fire) return;
      var cx = st.x, cz = st.z;
      for (var j = 0; j < 5; j++) { var a = j / 5 * TAU + 0.3; out.fireStone.push({ x: cx + Math.cos(a) * 0.62, z: cz + Math.sin(a) * 0.62, y: 0.08, s: 0.17 + rng() * 0.05, ry: rng() * TAU, col: hslHex(0.60, 0.05, 0.48 + rng() * 0.12) }); }
      [[0.45, 0.086], [1.65, 0.086], [2.75, 0.086]].forEach(function (lg) { out.fireLog.push({ x: cx, y: lg[1], z: cz, ry: lg[0], rz: Math.PI / 2, s: 1 }); });
      out.fireFlame.push({ x: cx, z: cz, y: 0.04, s: 1, ry: rng() * TAU });
    });

    out.counts = {
      pine: out.pine.length, broad: out.broad.length, farTrees: out.farPine.length + out.farBroad.length,
      bush: out.bush.length, grass: out.grass.length, flower: out.flower.length, flowerClusters: fClusters.length,
      rockS: out.rockS.length, rockB: out.rockB.length, mound: out.mound.length,
      fencePosts: out.fencePosts.length, fenceRails: out.fenceRails.length,
      signs: out.signPost.length, fires: out.fireFlame.length, landmark: out.landmark.length
    };
    return out;
  }

  /* ================================================================ 순수: 떠도는 무리 계획 (12~34m 시야 밴드) */
  function anchorOk(x, z, px, pz, placed, blockedFn) {
    if (Math.abs(x) > 95 || Math.abs(z) > 95) return false;
    if (Math.hypot(x, z) < FIELD_MIN_R + 0.8) return false;
    if (Math.hypot(x - SNOW.x, z - SNOW.z) < SNOW.r + 0.8) return false;
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 0.8) return false;
    if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r + 0.8) return false;
    if (Math.hypot(x - CITADEL.x, z - CITADEL.z) < CITADEL.r + 1.0) return false;
    var i;
    for (i = 0; i < CAMP_ANCHORS.length; i++) if (Math.hypot(x - CAMP_ANCHORS[i].x, z - CAMP_ANCHORS[i].z) < 9) return false;
    for (i = 0; i < CHESTS.length; i++) if (Math.hypot(x - CHESTS[i][0], z - CHESTS[i][1]) < 3.5) return false;
    for (i = 0; i < CAGES.length; i++) if (Math.hypot(x - CAGES[i][0], z - CAGES[i][1]) < 3.5) return false;
    for (i = 0; i < SITE_CLEAR.length; i++) if (Math.hypot(x - SITE_CLEAR[i].x, z - SITE_CLEAR[i].z) < 4.0) return false;
    for (i = 0; i < placed.length; i++) if (Math.hypot(x - placed[i].x, z - placed[i].z) < 7.5) return false;
    var dP = Math.hypot(x - px, z - pz);
    if (dP < PACK_NEAR || dP > PACK_FAR) return false;
    if (blockedFn && blockedFn(x, z)) return false;
    return true;
  }
  function planPacks(px, pz, opt) {
    opt = opt || {};
    var rng = rngOf(opt.seed != null ? (opt.seed >>> 0) : 0x9E3779B1);
    var rr = Math.hypot(px, pz);
    var outward = rr > 0.001 ? Math.atan2(pz, px) : 0;
    var bases = [];
    if (opt.baseAngle != null && isFinite(opt.baseAngle)) { bases.push(opt.baseAngle); bases.push(opt.baseAngle + 0.6); bases.push(opt.baseAngle - 0.6); }
    bases.push(outward); bases.push(outward + 0.7); bases.push(outward - 0.7);
    bases.push(Math.PI / 2); bases.push(-Math.PI / 2); bases.push(0); bases.push(Math.PI);
    var blockedFn = opt.blocked || null;
    var offs = opt.offsets || [0, 0.62, -0.62];
    var dists = opt.dists || [15, 22, 29];
    var packs = [];
    for (var i = 0; i < PACK_CAP; i++) {
      var off = offs[i] != null ? offs[i] : 0, d0 = dists[i] != null ? dists[i] : (15 + i * 7);
      var jit = (rng() - 0.5) * 0.14;
      var cands = [
        [off + jit, d0], [off + jit, d0 + 4], [off + jit + 0.35, d0], [off + jit - 0.35, d0],
        [off + jit + 0.65, d0 + 2], [off + jit - 0.65, d0 + 2],
        [0, 17], [0.5, 20], [-0.5, 20], [0, 26], [0.6, 30], [-0.6, 30]
      ];
      var placed = null;
      for (var b = 0; b < bases.length && !placed; b++) {
        for (var t = 0; t < cands.length && !placed; t++) {
          var a = bases[b] + cands[t][0], d = Math.min(PACK_FAR - 0.5, cands[t][1]);
          if (d < PACK_NEAR) continue;
          var x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
          if (anchorOk(x, z, px, pz, packs, blockedFn)) placed = { index: i, x: +x.toFixed(2), z: +z.toFixed(2), dist: +Math.hypot(x - px, z - pz).toFixed(1), angle: +a.toFixed(3), roles: PACK_ROLES[i].slice() };
        }
      }
      if (placed) packs.push(placed);
    }
    return packs;
  }
  function packInView(packs, px, pz, lo, hi) {
    var a = lo == null ? PACK_NEAR : lo, b = hi == null ? PACK_FAR : hi, n = 0, m = 0;
    packs = packs || [];
    for (var i = 0; i < packs.length; i++) {
      var p = packs[i], d = Math.hypot(p.x - px, p.z - pz);
      if (d >= a && d <= b) {
        n++;
        if (p.mobs) { for (var k = 0; k < p.mobs.length; k++) if (p.mobs[k] && p.mobs[k].active && !p.mobs[k].dying) m++; }
        else if (p.roles) m += p.roles.length;
      }
    }
    return { packs: n, mobs: m };
  }

  /* ================================================================ 실행: 외곽 들판 프롭 (InstancedMesh + KayKit 클론) */
  function isLowSpec() {
    try { return (W.quality === 'low' || W.quality === 'ultra' || W.lowFps === true || (W.particleScale != null && W.particleScale <= 0.5)); } catch (e) { return false; }
  }
  function buildOuterField(sc, Fd, opt) {
    if (!sc || !Fd || Fd._v171FieldBuilt) return null;
    if (!THREE) return null;
    Fd._v171FieldBuilt = true;
    var low = opt && opt.low != null ? !!opt.low : isLowSpec();
    Fd._v171LowSpec = low;
    var plan = planOuterField({ low: low, seed: 0x171F1E1D });
    var solidsAdded = 0, clones = 0, meshCount = 0, insts = 0, tris = 0;
    var nearRuntime = function (x, z, pad) {
      var i, q;
      if (Fd.solids) for (i = 0; i < Fd.solids.length; i++) { q = Fd.solids[i]; if (Math.hypot(x - q.x, z - q.z) < (q.r || 0.5) + pad) return true; }
      if (Fd.rocks) for (i = 0; i < Fd.rocks.length; i++) { q = Fd.rocks[i]; if (q.alive !== false && Math.hypot(x - q.x, z - q.z) < (q.r || 0.5) + pad) return true; }
      if (Fd.treeCols) for (i = 0; i < Fd.treeCols.length; i++) { q = Fd.treeCols[i]; if (Math.hypot(x - q.x, z - q.z) < (q.r || 0.4) + pad) return true; }
      return false;
    };
    var addSolid = function (x, z, r, kind, h) {
      if (!Fd.solids) Fd.solids = [];
      Fd.solids.push({ x: x, z: z, r: r, kind: kind || 'prop', h: h == null ? 9 : h });
      solidsAdded++;
    };
    var keep = function (arr, pad) { return arr.filter(function (it) { return !nearRuntime(it.x, it.z, pad); }); };
    var m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), e4 = new THREE.Euler(), col = new THREE.Color();
    var meshes = [];
    function makeInst(name, geo, matOpt, list, layerOpt) {
      var n = list.length; if (!n) return null;
      layerOpt = layerOpt || {};
      var mat = new THREE.MeshStandardMaterial({
        color: layerOpt.baseColor == null ? 0xffffff : layerOpt.baseColor,
        roughness: layerOpt.rough == null ? 0.88 : layerOpt.rough,
        metalness: layerOpt.metal || 0,
        flatShading: !!layerOpt.flat,
        envMapIntensity: layerOpt.env == null ? 0.22 : layerOpt.env,
        emissive: layerOpt.emissive == null ? 0x000000 : layerOpt.emissive,
        emissiveIntensity: layerOpt.emissiveI == null ? 0 : layerOpt.emissiveI
      });
      var mesh = new THREE.InstancedMesh(geo, mat, n);
      mesh.frustumCulled = false;
      mesh.name = name;
      for (var i = 0; i < n; i++) {
        var it = list[i], s = it.s != null ? it.s : 1;
        e4.set(it.rx || 0, it.ry || 0, it.rz || 0); q4.setFromEuler(e4);
        p4.set(it.x, it.y || 0, it.z);
        s4.set(s * (it.sx || 1), s * (it.sy || 1), s * (it.sz || 1));
        m4.compose(p4, q4, s4); mesh.setMatrixAt(i, m4);
        if (it.col != null) { col.setHex(it.col); mesh.setColorAt(i, col); }
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = layerOpt.cast != null ? !!layerOpt.cast : !low;
      mesh.receiveShadow = layerOpt.receive != null ? !!layerOpt.receive : true;
      sc.add(mesh); meshes.push(mesh); meshCount++; insts += n;
      try { if (geo.index) tris += (geo.index.count / 3) * n; else if (geo.attributes.position) tris += (geo.attributes.position.count / 3) * n; } catch (e) {}
      return mesh;
    }
    function regInstFade(mesh, list, radFn) {
      try {
        if (!mesh || !W._mkInstFade || !Fd.occluders) return;
        var attr = W._mkInstFade(mesh, list.length);
        for (var i = 0; i < list.length; i++) Fd.occluders.push({ kind: 'inst', x: list[i].x, z: list[i].z, r: radFn(list[i]), cur: 1, _last: 1, _hit: false, _flag: false, attrs: [[attr, i]], mesh: mesh });
      } catch (e) {}
    }
    /* ---- 런타임(world.js 수목·바위·solids) 장애물 회피 ---- */
    var pineNear = keep(plan.pine, 0.85), broadNear = keep(plan.broad, 0.85);
    var bush = keep(plan.bush, 0.3), grass = keep(plan.grass, -0.15), flower = keep(plan.flower, -0.15);
    var rockB = keep(plan.rockB, 1.1), rockS = keep(plan.rockS, 0.2), mound = keep(plan.mound, 2.5);
    var fencePosts = keep(plan.fencePosts, 0.3), fenceRails = keep(plan.fenceRails, 0.1);
    var signPost = keep(plan.signPost, 0.4), signBoard = keep(plan.signBoard, 0.4);
    var fireStone = keep(plan.fireStone, 0.2), fireLog = keep(plan.fireLog, 0.2), fireFlame = keep(plan.fireFlame, 0.4);

    /* ---- 나무 (가까운 것 + 수평선 실루엣 합쳐 인스턴싱 4콜) ---- */
    var pineAll = pineNear.concat(plan.farPine), broadAll = broadNear.concat(plan.farBroad);
    if (pineAll.length) {
      var trGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.6, 6); trGeo.translate(0, 0.8, 0);
      var lfGeo = new THREE.ConeGeometry(1.3, 3.0, 7); lfGeo.translate(0, 2.8, 0);
      makeInst('fieldPineTrunk', trGeo, { rough: 0.92, env: 0.18 }, pineAll, { cast: !low, receive: true });
      var pineLeaf = makeInst('fieldPineLeaves', lfGeo, { rough: 0.86, flat: true, env: 0.26 }, pineAll, { cast: !low, receive: true });
      regInstFade(pineLeaf, pineNear, function (it) { return 1.3 * it.s + 0.15; });
    }
    if (broadAll.length) {
      var btrGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.1, 7); btrGeo.translate(0, 1.05, 0);
      var bcnGeo = new THREE.IcosahedronGeometry(1.55, 1); bcnGeo.scale(1, 0.92, 1); bcnGeo.translate(0, 3.15, 0);
      makeInst('fieldBroadTrunk', btrGeo, { rough: 0.92, env: 0.18 }, broadAll, { cast: !low, receive: true });
      var broadCan = makeInst('fieldBroadCanopy', bcnGeo, { rough: 0.88, flat: true, env: 0.22 }, broadAll, { cast: !low, receive: true });
      regInstFade(broadCan, broadNear, function (it) { return 1.55 * it.s + 0.15; });
    }
    /* ---- 풀숲 · 들꽃 · 관목 ---- */
    if (grass.length) {
      var gGeo = new THREE.ConeGeometry(0.09, 0.56, 3, 1, true); gGeo.translate(0, 0.28, 0);
      makeInst('fieldGrass', gGeo, { rough: 0.9, env: 0.25 }, grass, { cast: false, receive: false });
    }
    if (flower.length) {
      var fGeo = new THREE.SphereGeometry(0.15, 6, 4);
      makeInst('fieldFlower', fGeo, { rough: 0.55, env: 0.3 }, flower, { cast: false, receive: true });
      var fsGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.32, 4); fsGeo.translate(0, 0.16, 0);
      makeInst('fieldFlowerStem', fsGeo, { rough: 0.9, env: 0.2, baseColor: 0x4f9a44 }, plan.flowerStem.filter(function (st) { return !nearRuntime(st.x, st.z, -0.15); }), { cast: false, receive: false });
    }
    if (bush.length) {
      var buGeo = new THREE.IcosahedronGeometry(0.6, 0); buGeo.scale(1.35, 0.82, 1.2); buGeo.translate(0, 0.32, 0);
      makeInst('fieldBush', buGeo, { rough: 0.9, flat: true, env: 0.2 }, bush, { cast: false, receive: true });
    }
    /* ---- 바위 · 언덕 ---- */
    if (rockS.length) {
      var rsGeo = new THREE.DodecahedronGeometry(1, 0);
      makeInst('fieldRockSmall', rsGeo, { rough: 0.92, flat: true, env: 0.2 }, rockS, { cast: false, receive: true });
    }
    if (rockB.length) {
      var rbGeo = new THREE.DodecahedronGeometry(1, 0);
      var rb = makeInst('fieldRockBig', rbGeo, { rough: 0.92, flat: true, env: 0.2 }, rockB, { cast: !low, receive: true });
      regInstFade(rb, rockB, function (it) { return 0.95 * it.s + 0.1; });
    }
    if (mound.length) {
      var mdGeo = new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2);
      makeInst('fieldMound', mdGeo, { rough: 0.96, env: 0.2 }, mound, { cast: false, receive: true });
    }
    /* ---- 나무 울타리 · 이정표 ---- */
    if (fencePosts.length) {
      var fpGeo = new THREE.BoxGeometry(0.13, 1.0, 0.13); fpGeo.translate(0, 0.5, 0);
      makeInst('fieldFencePost', fpGeo, { rough: 0.9, env: 0.18, baseColor: 0xa9743f }, fencePosts, { cast: false, receive: true });
    }
    if (fenceRails.length) {
      var frGeo = new THREE.BoxGeometry(0.07, 0.11, 1);
      makeInst('fieldFenceRail', frGeo, { rough: 0.9, env: 0.18, baseColor: 0xb07d45 }, fenceRails, { cast: false, receive: true });
    }
    if (signPost.length) {
      var spGeo = new THREE.CylinderGeometry(0.07, 0.09, 1.5, 6); spGeo.translate(0, 0.75, 0);
      makeInst('fieldSignPost', spGeo, { rough: 0.88, env: 0.18, baseColor: 0x8a5c34 }, signPost, { cast: false, receive: true });
      var sbGeo = new THREE.BoxGeometry(0.9, 0.42, 0.1);
      makeInst('fieldSignBoard', sbGeo, { rough: 0.84, env: 0.2, baseColor: 0xd8b071 }, signBoard, { cast: false, receive: true });
    }
    /* ---- 캠프파이어 (돌 · 장작 · 불꽃) ---- */
    if (fireStone.length) {
      var fs2Geo = new THREE.DodecahedronGeometry(1, 0);
      makeInst('fieldFireStone', fs2Geo, { rough: 0.92, flat: true, env: 0.2 }, fireStone, { cast: false, receive: true });
    }
    if (fireLog.length) {
      var flGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.85, 6);
      makeInst('fieldFireLog', flGeo, { rough: 0.92, env: 0.15, baseColor: 0x6e4a26 }, fireLog, { cast: false, receive: true });
    }
    if (fireFlame.length) {
      var ffGeo = new THREE.ConeGeometry(0.24, 0.62, 5); ffGeo.translate(0, 0.31, 0);
      makeInst('fieldFireFlame', ffGeo, { baseColor: 0xffb347, emissive: 0xff7a1e, emissiveI: 1.15, rough: 0.6, env: 0.1 }, fireFlame, { cast: false, receive: false });
    }
    /* ---- 충돌 등록 ---- */
    pineNear.concat(broadNear).forEach(function (it) { addSolid(it.x, it.z, 0.3 * it.s + 0.3, 'tree', 9); });
    rockB.forEach(function (it) { addSolid(it.x, it.z, 0.85 * it.s, 'rock', 9); });
    fencePosts.forEach(function (it) { addSolid(it.x, it.z, 0.22, 'fence', 0.92); });
    signPost.forEach(function (it) { addSolid(it.x, it.z, 0.2, 'sign', 0.95); });
    fireFlame.forEach(function (it) { addSolid(it.x, it.z, 0.68, 'prop', 0.95); });
    /* ---- KayKit 랜드마크 클론 (상자 · 수레 · 무너진 기둥 · 언덕) ---- */
    var kk = W.ASSETS && W.ASSETS.kk;
    if (kk && W.cloneGltf) {
      plan.landmark.forEach(function (lm) {
        try {
          if (nearRuntime(lm.x, lm.z, 0.35)) return;
          var gl = kk[lm.key]; if (!gl) return;
          var o = W.cloneGltf(gl, { h: lm.h, ry: lm.ry || 0, center: true, shadow: !low });
          if (!o || !o.model) return;
          o.model.position.x = lm.x; o.model.position.z = lm.z;
          if (lm.tilt) o.model.rotation.z = lm.tilt;
          sc.add(o.model); clones++;
          addSolid(lm.x, lm.z, lm.r, lm.kind, lm.hh);
          if (Fd.occluders && o.height >= 1.2) {
            var mats = [];
            o.model.traverse(function (mm) { if ((mm.isMesh || mm.isSkinnedMesh) && mm.material) { (Array.isArray(mm.material) ? mm.material : [mm.material]).forEach(function (m) { if (m && !m.userData._occReg) { m.userData._occReg = true; mats.push({ m: m, tr: !!m.transparent, op: m.opacity, dw: m.depthWrite !== false }); } }); } });
            if (mats.length) Fd.occluders.push({ kind: 'obj', x: lm.x, z: lm.z, r: 0.6, cur: 1, _last: 1, _hit: false, _flag: false, mats: mats, name: lm.key });
          }
        } catch (e) {}
      });
    }
    var counts = {
      instancedMeshes: meshCount, instances: insts, estTris: Math.round(tris), clones: clones, solidsAdded: solidsAdded,
      pine: pineAll.length, broad: broadAll.length, farTrees: plan.farPine.length + plan.farBroad.length,
      bush: bush.length, grass: grass.length, flower: flower.length, flowerClusters: plan.counts.flowerClusters,
      rockS: rockS.length, rockB: rockB.length, mound: mound.length,
      fencePosts: fencePosts.length, fenceRails: fenceRails.length, signs: signPost.length, fires: fireFlame.length
    };
    Fd.fieldLife = { built: true, version: VERSION, low: low, planSeed: '0x171F1E1D', counts: counts, meshes: meshes.map(function (m) { return { name: m.name, count: m.count }; }) };
    return Fd.fieldLife;
  }

  /* ================================================================ 실행: 떠도는 무리 (들판 몹 밀도 복구) */
  var PK = { plan: null, planPx: 0, planPz: 0, planT: 0, replans: 0, spawns: 0, refills: 0, despawns: 0, active: 0, lastReason: '' };
  function safeDist(x, z) {
    try { if (typeof window !== 'undefined' && window.VillageSafeZone && window.VillageSafeZone.signedDist) return window.VillageSafeZone.signedDist(x, z); } catch (e) {}
    return Math.hypot(x, z) - SAFE_R;
  }
  function runtimeBlocked(x, z) {
    var Fd = W.field; if (!Fd) return false;
    if (Math.abs(x) > 95 || Math.abs(z) > 95) return true;
    if (W.canWalk && !W.canWalk(x, z)) return true;
    var i, q;
    if (Fd.solids) for (i = 0; i < Fd.solids.length; i++) { q = Fd.solids[i]; if (Math.hypot(x - q.x, z - q.z) < (q.r || 0.5) + 1.2) return true; }
    if (Fd.rocks) for (i = 0; i < Fd.rocks.length; i++) { q = Fd.rocks[i]; if (q.alive !== false && Math.hypot(x - q.x, z - q.z) < (q.r || 0.5) + 1.0) return true; }
    if (Fd.treeCols) for (i = 0; i < Fd.treeCols.length; i++) { q = Fd.treeCols[i]; if (Math.hypot(x - q.x, z - q.z) < (q.r || 0.4) + 1.0) return true; }
    return false;
  }
  function unflashMob(m) {
    try {
      if (!m || !m.mats) return;
      m.mats.forEach(function (mm) {
        if (mm && mm.userData) {
          if (mm.emissive && mm.userData.baseEmissive != null) mm.emissive.setHex(mm.userData.baseEmissive);
          if (mm.userData.baseEmissiveI != null && mm.emissiveIntensity != null) mm.emissiveIntensity = mm.userData.baseEmissiveI;
          mm.userData._fOrig = undefined;
        }
      });
    } catch (e) {}
  }
  function createPackMobs() {
    var WILD = W.wildV93; if (!WILD || !WILD.pool || !W.monClone) return 0;
    if (WILD._v171PackMobs) return WILD._v171PackMobs.length;
    var sc = W.field && W.field.scene; if (!sc) return 0;
    var ROLE_H = { warrior: 2.2, rogue: 1.4, archer: 1.5, boss: 2.8 };
    var mobs = [];
    for (var p = 0; p < PACK_CAP; p++) {
      var ros = PACK_ROSTER[p], roles = PACK_ROLES[p];
      for (var k = 0; k < roles.length; k++) {
        var role = roles[k], src = ros[role] || role;
        var m = null;
        try { m = W.monClone(src, { h: ROLE_H[role] || 1.6, shadow: true }); } catch (e) { m = null; }
        if (!m || !m.group) continue;
        m.group.visible = false; m.src = src;
        sc.add(m.group);
        var spd = role === 'rogue' ? 4.6 : (role === 'archer' ? 3.7 : 3.2);
        var dmg = role === 'warrior' ? 10 : 7;
        var ent = {
          m: m, role: role, src: src, hover: 0, active: false, dying: false, dieT: 0, pack: p, packSlot: k, v171pack: true,
          spd: spd, dmg: dmg, hp: 0, maxHp: 0, x: 0, z: 0, hx: 0, hz: 0, sx: 0, sz: 0, ang: 0, ph: Math.random() * 6.28,
          state: 'idle', phase: '', phaseT: 0, swingHit: true, wanderT: 1 + Math.random() * 2, moving: false,
          sqT: 0, sqAmt: 0, flashT: 0, atkCd: 0, atkT: 0, _refillT: null
        };
        WILD.pool.push(ent); mobs.push(ent);
      }
    }
    if (!mobs.length) return 0;
    WILD._v171PackMobs = mobs;
    WILD._v171PackMobCount = mobs.length;
    return mobs.length;
  }
  function spawnPackMob(ent, x, z, hx, hz) {
    ent.active = true; ent.dying = false; ent.dieT = 0; ent.sqT = 0; ent.sqAmt = 0; ent._refillT = null;
    ent.group = ent.m.group; ent.m.group.scale.set(1, 1, 1); ent.m.group.visible = true;
    if (ent.m._flashTo) { try { clearTimeout(ent.m._flashTo); } catch (e) {} }
    unflashMob(ent.m); ent.m.flashT = 0;
    ent.x = x; ent.z = z; ent.hx = hx; ent.hz = hz; ent.sx = x; ent.sz = z;
    ent.ang = Math.random() * 6.28; ent.ph = Math.random() * 6.28; ent.state = 'idle';
    var hatk = 6; try { hatk = Math.max(6, (W.heroGear ? W.heroGear().atk : 12)); } catch (e) {}
    ent.maxHp = ent.role === 'warrior' ? Math.round(hatk * 9) : Math.round(hatk * 6);
    ent.hp = ent.maxHp;
    ent.phase = ''; ent.phaseT = 0; ent.swingHit = true; ent.wanderT = 1 + Math.random() * 2;
    ent.group.position.set(x, 0, z); ent.group.rotation.y = Math.PI;
    if (ent.tele) ent.tele.visible = false; if (ent.teleArc) ent.teleArc.visible = false;
    if (ent.teleFill) ent.teleFill.visible = false; if (ent.teleWarn) ent.teleWarn.visible = false;
    try { ent.m.mixer && ent.m.mixer.stopAllAction(); } catch (e) {}
    var a = ent.m.acts && ent.m.acts.idle;
    if (a) { try { a.reset(); a.play(); ent.m.cur = a; } catch (e) {} }
    return ent;
  }
  function despawnPackMob(ent) {
    if (!ent) return;
    ent.active = false; ent.dying = false; ent.dieT = 0; ent.hp = 0; ent.phase = ''; ent.phaseT = 0; ent._refillT = null; ent.state = 'idle';
    if (ent.m && ent.m.group) ent.m.group.visible = false;
  }
  function countActive(list) { var n = 0; for (var i = 0; i < list.length; i++) if (list[i].active && !list[i].dying) n++; return n; }
  function viewBaseAngle(P) {
    try { var fb = W.fieldBasis ? W.fieldBasis() : null; if (fb && fb.fwd) return Math.atan2(fb.fwd[1], fb.fwd[0]); } catch (e) {}
    return (P && (P.x || P.z)) ? Math.atan2(P.z, P.x) : Math.PI / 2;
  }
  function applyPlan(P) {
    var WILD = W.wildV93; var mobs = WILD && WILD._v171PackMobs; if (!mobs) return 0;
    var baseA = viewBaseAngle(P);
    var want = null;
    for (var att = 0; att < 3 && (!want || want.length < 2); att++) {
      want = planPacks(P.x, P.z, { seed: (PK.replans = (PK.replans || 0) + 1) * 7919 + att * 131 + Math.floor(Math.abs(P.x) * 7 + Math.abs(P.z) * 13), baseAngle: baseA, blocked: runtimeBlocked });
    }
    var prevPlan = PK.plan || [];
    var nplan = [];
    for (var i = 0; i < PACK_CAP; i++) {
      var w = null; for (var j = 0; j < want.length; j++) if (want[j].index === i) w = want[j];
      var pm = mobs.filter(function (e) { return e.pack === i; });
      var old = null; for (var o = 0; o < prevPlan.length; o++) if (prevPlan[o].index === i) old = prevPlan[o];
      var busy = false;
      for (var m = 0; m < pm.length; m++) {
        var e = pm[m];
        if (e.active && !e.dying && (e.state === 'chase' || e.phase || Math.hypot(e.x - P.x, e.z - P.z) < 16)) { busy = true; break; }
      }
      if (old && busy && Math.hypot(old.x - P.x, old.z - P.z) < PACK_VIEW_R) { nplan.push({ index: i, x: old.x, z: old.z, mobs: pm, roles: old.roles }); continue; }
      if (!w) {
        if (old && busy) { nplan.push({ index: i, x: old.x, z: old.z, mobs: pm, roles: old.roles }); }
        else { for (var d0 = 0; d0 < pm.length; d0++) { if (pm[d0].active && !pm[d0].dying) { despawnPackMob(pm[d0]); PK.despawns++; } } }
        continue;
      }
      for (var d1 = 0; d1 < pm.length; d1++) { if (pm[d1].active && !pm[d1].dying) { despawnPackMob(pm[d1]); PK.despawns++; } }
      var cnt = pm.length;
      for (var k0 = 0; k0 < cnt; k0++) {
        var a = k0 / cnt * TAU + PK.replans * 0.7 + i * 1.3 + (Math.random() - 0.5) * 0.5;
        var rad = 1.3 + (k0 % 2) * 0.75;
        var sx = w.x + Math.cos(a) * rad, sz = w.z + Math.sin(a) * rad;
        spawnPackMob(pm[k0], sx, sz, w.x, w.z); PK.spawns++;
      }
      /* 등장 먼지 링 (3D LowPolyVFX, 있으면) */
      try { if (W.field && W.field.fx && W.field.fx.ring) W.field.fx.ring(w.x, w.z, { color: 0xffe9a8, r0: 0.3, r1: 1.8, life: 0.4 }); } catch (e) {}
      nplan.push({ index: i, x: w.x, z: w.z, mobs: pm, roles: w.roles });
    }
    PK.plan = nplan.length ? nplan : null; PK.planPx = P.x; PK.planPz = P.z; PK.active = countActive(mobs);
    return want.length;
  }
  function tickPackRefill(dt, P) {
    if (!PK.plan) return;
    for (var p = 0; p < PK.plan.length; p++) {
      var pk = PK.plan[p], dP = Math.hypot(pk.x - P.x, pk.z - P.z);
      for (var k = 0; k < pk.mobs.length; k++) {
        var e = pk.mobs[k]; if (!e) continue;
        if (e.dying) continue;
        if (e.active) { if (dP > 52 && e.state !== 'chase' && e.state !== 'dead') { despawnPackMob(e); PK.despawns++; } continue; }
        if (e._refillT == null) e._refillT = PACK_REFILL_T;
        e._refillT -= dt;
        if (e._refillT <= 0 && dP < 46) {
          var hx = e.sx != null ? e.sx : pk.x, hz = e.sz != null ? e.sz : pk.z;
          spawnPackMob(e, hx, hz, pk.x, pk.z); PK.refills++;
        }
      }
    }
  }
  function packTick(dt) {
    var Fd = W.field, WILD = W.wildV93, P = Fd && Fd.player;
    if (!Fd || !WILD || !P) return;
    if (D.app && D.app.mode && D.app.mode !== 'field') return;
    /* v172 병렬 5 (#71271): 본게임 3D 정지(2D 미니게임·아쿠아) 중에는 들판 몹 무리 업데이트 0 */
    try { var _am = (typeof window !== 'undefined' && window.CPL && window.CPL.ActiveMode) || D.ActiveMode; if (_am && _am.isMainWorldPaused && _am.isMainWorldPaused()) return; } catch (e) {}
    if (W.wildUiPaused && W.wildUiPaused()) return;
    if (!WILD._v171PackMobs) { if (!createPackMobs()) return; }
    var mobs = WILD._v171PackMobs;
    if (!(dt > 0)) dt = 0.016;
    var inField = safeDist(P.x, P.z) > 0.75;
    if (!inField) {
      if (PK.plan) {
        for (var i = 0; i < mobs.length; i++) { var e = mobs[i]; if (e.dying) continue; if (e.active) { despawnPackMob(e); PK.despawns++; } }
        PK.plan = null; PK.active = 0; PK.planT = 0;
      }
      return;
    }
    PK.planT -= dt;
    var need = false, why = '';
    if (!PK.plan || PK.plan.length < 2) { need = true; why = 'no-plan'; }
    else if (Math.hypot(P.x - PK.planPx, P.z - PK.planPz) > PACK_REPOS_DIST) { need = true; why = 'moved'; }
    else {
      var inBand = 0, anyNear = false, allFar = true;
      for (var p = 0; p < PK.plan.length; p++) {
        var pk = PK.plan[p], d = Math.hypot(pk.x - P.x, pk.z - P.z), alive = 0;
        for (var k = 0; k < pk.mobs.length; k++) if (pk.mobs[k].active && !pk.mobs[k].dying) alive++;
        if (alive > 0 || d < 40) allFar = false;
        if (alive > 0) { if (d <= PACK_VIEW_R) anyNear = true; if (d >= PACK_NEAR && d <= PACK_FAR) inBand++; }
      }
      if (allFar) { need = true; why = 'all-far'; }
      else if (!anyNear) { need = true; why = 'none-near'; }
      else if (inBand === 0) { need = true; why = 'no-band'; }
    }
    if (need && PK.planT <= 0) { PK.lastReason = why; applyPlan(P); PK.planT = 0.8; }
    tickPackRefill(dt, P);
    PK.active = countActive(mobs);
  }
  function packState() {
    var plan = PK.plan || [], P = W.field && W.field.player;
    var mobs = (W.wildV93 && W.wildV93._v171PackMobs) || [];
    return {
      active: PK.active, total: mobs.length, cap: PACK_MAX_MOBS, packs: plan.length,
      plan: plan.map(function (p) { return { x: p.x, z: p.z, alive: p.mobs.filter(function (e) { return e.active && !e.dying; }).length, dist: P ? +Math.hypot(p.x - P.x, p.z - P.z).toFixed(1) : null }; }),
      inView: P ? packInView(plan, P.x, P.z, PACK_NEAR, PACK_FAR) : null,
      replans: PK.replans || 0, spawns: PK.spawns || 0, refills: PK.refills || 0, despawns: PK.despawns || 0, lastReason: PK.lastReason || ''
    };
  }
  function forceReplan() {
    var P = W.field && W.field.player; if (!P) return 0;
    PK.plan = null; PK.planT = 0;
    return applyPlan(P);
  }

  /* ================================================================ 요정 말풍선 래핑 ("소가 기다려!" → "야생 소가 기다려!") */
  /* 44593 교훈: 래퍼 플래그만으로 재래핑을 막으면 다른 모듈이 위에 래퍼를 얹은 뒤 재설치 때 이중 래핑된다 —
     모듈 스코프 1회 플래그로 이 모듈은 딱 한 번만 감싼다 */
  var HOOKED = { fairy: false, build: false, update: false };
  function hookFairyLine() {
    if (HOOKED.fairy) return true;
    if (typeof W.fairyLine !== 'function' || W.fairyLine.__v171fl) return false;
    HOOKED.fairy = true;
    var orig = W.fairyLine;
    var wrapped = function () {
      var line = orig.apply(this, arguments);
      try { line = naturalWildLine(line, W.field && W.field.guide); } catch (e) {}
      return line;
    };
    wrapped.__v171fl = true; wrapped._orig = orig; W.fairyLine = wrapped;
    return true;
  }

  /* ================================================================ 런타임 훅 */
  function hookBuild() {
    if (HOOKED.build) return true;
    if (typeof W.buildFieldScene !== 'function' || W.buildFieldScene.__v171fl) return false;
    HOOKED.build = true;
    var orig = W.buildFieldScene;
    var wrapped = function () {
      var sc = orig.apply(this, arguments);
      try { if (W.field && W.field.scene) buildOuterField(sc || W.field.scene, W.field); } catch (e) { try { W.field._v171Err = String(e && e.stack || e); } catch (er) {} }
      return sc;
    };
    wrapped.__v171fl = true; wrapped._orig = orig; W.buildFieldScene = wrapped;
    return true;
  }
  function hookUpdate() {
    if (HOOKED.update) return true;
    if (typeof W.updateField !== 'function' || W.updateField.__v171fl) return false;
    HOOKED.update = true;
    var orig = W.updateField;
    var wrapped = function (dt) {
      var r = orig.apply(this, arguments);
      /* v172 병렬 5 (#71271): 원본 updateField 가 일시정지로 건너뛰어도 wrapper 가 packTick 을 돌리지 않도록 게이트 */
      try { var _am = (typeof window !== 'undefined' && window.CPL && window.CPL.ActiveMode) || D.ActiveMode; if (!(_am && _am.isMainWorldPaused && _am.isMainWorldPaused())) packTick(+dt || 0.016); } catch (e) { try { W.field._v171PackErr = String(e && e.stack || e); } catch (er) {} }
      return r;
    };
    wrapped.__v171fl = true; wrapped._orig = orig; W.updateField = wrapped;
    return true;
  }
  function install() {
    try { hookFairyLine(); } catch (e) {}
    try { hookBuild(); } catch (e) {}
    try { hookUpdate(); } catch (e) {}
    try { if (W.field && W.field.scene && !W.field._v171FieldBuilt) buildOuterField(W.field.scene, W.field); } catch (e) {}
    return true;
  }

  var API = {
    version: VERSION, name: 'FieldLife',
    SAFE_R: SAFE_R, FIELD_MIN_R: FIELD_MIN_R, BOUND: BOUND,
    PACK_CAP: PACK_CAP, PACK_SIZES: PACK_SIZES, PACK_MAX_MOBS: PACK_MAX_MOBS,
    PACK_NEAR: PACK_NEAR, PACK_FAR: PACK_FAR, PACK_VIEW_R: PACK_VIEW_R, PACK_REPOS_DIST: PACK_REPOS_DIST, PACK_REFILL_T: PACK_REFILL_T,
    ROADS: ROADS, CAMP_ANCHORS: CAMP_ANCHORS, SITES: SITES, FENCE_LINES: FENCE_LINES, SIGNS: SIGNS, LANDMARK_CLONES: LANDMARK_CLONES,
    PACK_ROLES: PACK_ROLES, PACK_ROSTER: PACK_ROSTER,
    isReserved: isReserved, distSeg: distSeg,
    planOuterField: planOuterField, planPacks: planPacks, packInView: packInView, subjectParticle: subjectParticle, naturalWildLine: naturalWildLine,
    buildOuterField: buildOuterField, packTick: packTick, packState: packState, forceReplan: forceReplan,
    install: install,
    state: function () {
      var Fd = W.field || {};
      return { version: VERSION, installed: !!(W.buildFieldScene && W.buildFieldScene.__v171fl), built: !!Fd._v171FieldBuilt, low: Fd._v171LowSpec != null ? !!Fd._v171LowSpec : isLowSpec(), detail: Fd.fieldLife || null, packs: packState(), fairyWrapped: !!(W.fairyLine && W.fairyLine.__v171fl), err: Fd._v171Err || null, packErr: Fd._v171PackErr || null };
    },
    _resetPacks: function () { PK.plan = null; PK.planPx = 0; PK.planPz = 0; PK.planT = 0; PK.active = 0; PK.lastReason = ''; }
  };

  try { W.fieldLife = API; } catch (e) {}
  try { (typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this)).FieldLife = API; } catch (e) {}
  try { if (typeof module !== 'undefined' && module.exports) module.exports = API; } catch (e) {}
  try { install(); } catch (e) {}

})(window.CPL);
