/* v171 병렬 3 — 44579 들판→마을 경계 달릴 때 깜빡이는 빛/지형 Z-fighting 완치 검증
   실행: node tests/v171-flicker.test.js   (Node 전용 · Chromium/스크린샷 0)

   [A] node --check — 수정 3파일 + 이 테스트
   [B] 원인 1 · 마을 대문 바닥 겹침(z-fighting) — petland-v152-village-expand.js
       · vGateThreshold(46.10·46.72 두 줄) · vGateForestBand(47.70·48.26 두 줄) 가 같은 상면 y 에서 겹치지 않는다
       · 실제 모듈 + 실제 three.min.js 로 build() → 바닥 장식 전수 SAT 폴리곤 겹침 0 · 상면 Δy ≥ 0.05
   [C] 원인 2 · 들판 바닥 레이어 Z-fighting + camera.near — petland-world.js
       · camera.near 0.1 → 0.5 (모바일 depth 정밀도 5배)
       · 잔디 기준면 polygonOffset(+1) · 코블 0.04 · 흙길 0.075 · 결투장 0.06 · 물가 0.06 · 연못 0.09 · 수련 0.12 · 룬링 0.11 · 비콘 0.12/0.11
       · 44579 스샷의 하얀 가는 세모 = 들판 인스턴스 풀잎(instGrass) 이 레거시 색관리로 흰빛으로 타던 것 → 리니어 색 변환으로 초록 풀잎
   [D] 원인 3 · 그림자 카메라 텍셀 스내핑(달릴 때 10Hz 그림자 지글거림) — petland-world.js _shadowSnapPoint 실제 코드 검증
   [E] 원인 4 · 등불 PointLight 2개 풀링 스와핑/팝핑 — petland-v163-village-life.js applyLighting 실제 코드 검증
       (히스테리시스 ±4m · 페이드 lerp · 사정권 밖 즉시 교체) + 기존 v163 계약 테스트 통과
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const NODE_BIN = process.execPath;
const THREE = require(P('lib/three.min.js'));

const WORLD = fs.readFileSync(P('js/petland-world.js'), 'utf8');
const V152 = fs.readFileSync(P('js/petland-v152-village-expand.js'), 'utf8');
const V163 = fs.readFileSync(P('js/petland-v163-village-life.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 600)); }
}
function section(t) { console.log('\n' + t); }
const num = (src, re) => { const m = src.match(re); return m ? +m[1] : NaN; };

/* ================================================================ [A] 문법 */
section('=== [A] node --check — 수정 3 JS + 테스트 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-world.js', 'js/petland-v152-village-expand.js', 'js/petland-v163-village-life.js', 'tests/v171-flicker.test.js']) {
    const r = spawnSync(NODE_BIN, ['--check', P(f)], { encoding: 'utf8' });
    if (r.status !== 0) { okAll = false; msg += f + ': ' + String(r.stderr || '').slice(0, 160) + ' | '; }
  }
  ok('node --check 4파일 통과', okAll, msg);
  ok('기존 파일 계약 — petland-world.js 에 VillageExpand 언급 0 (v152 테스트 계약)', WORLD.indexOf('VillageExpand') < 0);
}

/* ================================================================ [B] 마을 대문 바닥 겹침(z-fighting) */
section('=== [B] 원인 1 — 마을 대문 문턱·숲 경계 띠 같은 상면 겹침(z-fighting) 완치 ===');
{
  ok('vGateThreshold — 방사 정렬(ry -ta2) · 방사 sx 0.56 · 상면 y 0.09 유지',
    /add\('cyl', zone, 'vGateThreshold', qxp, 0\.045, qzp, \{ ry: -ta2, sx: 0\.56, sy: 0\.09, sz: 0\.74,/.test(V152));
  ok('vGateThreshold — 예전 겹침 배치(ry: -ta2 + 0.35, sx: 0.9) 흔적 0', !/vGateThreshold', qxp, 0\.045, qzp, \{ ry: -ta2 \+ 0\.35, sx: 0\.9/.test(V152));
  ok('vGateForestBand — 방사 정렬(ry -oa) · sx 0.48 · 상면 0.06(≥0.05) · sy 0.06',
    /add\('cyl', zone, 'vGateForestBand', oxp, 0\.03, ozp, \{ ry: -oa, sx: 0\.48, sy: 0\.06, sz: 0\.72,/.test(V152));
  ok('gardenStone — 마당(0.08) 위로 분리(y 0.068 + gs*0.012 → 상면 0.103/0.115)', /add\('cyl', zone, 'gardenStone', stp\[0\], 0\.068 \+ gs \* 0\.012, stp\[1\]/.test(V152));
  ok('matStripe — 매트(0.085) 위 Δ0.03 (y 0.105)', /add\('box', zone, 'matStripe', x, 0\.105, z,/.test(V152));

  /* 실제 모듈 + 실제 three 로 build → 바닥 장식 전수 폴리곤(SAT) 겹침 검사 */
  const WORLD_SRC = WORLD;
  function grab(re) { const m = WORLD_SRC.match(re); return m ? m.slice(1).map(Number) : null; }
  const R = {
    POND: grab(/POND:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/),
    CAFE: grab(/CAFE:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*doorX:\s*(-?[\d.]+),\s*doorZ:\s*(-?[\d.]+)\s*\}/),
    ARENA: grab(/ARENA:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/),
    DUNGEON: grab(/DUNGEON:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/),
    ARCADE: grab(/ARCADE:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/),
    FOUNTAIN: grab(/FOUNTAIN:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/),
    DOCK: grab(/DOCK:\s*\{\s*x1:\s*(-?[\d.]+),\s*z1:\s*(-?[\d.]+),\s*x2:\s*(-?[\d.]+),\s*z2:\s*(-?[\d.]+)\s*\}/),
    RUINS: grab(/RUINS:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+)\s*\}/),
    SNOW: grab(/SNOW:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/),
    WELL: grab(/put\('building_well_green',\s*(-?[\d.]+),\s*(-?[\d.]+)/)
  };
  const field = {
    POND: { x: R.POND[0], z: R.POND[1], r: R.POND[2] },
    CAFE: { x: R.CAFE[0], z: R.CAFE[1], doorX: R.CAFE[2], doorZ: R.CAFE[3] },
    ARENA: { x: R.ARENA[0], z: R.ARENA[1], dx: R.ARENA[2], dz: R.ARENA[3] },
    DUNGEON: { x: R.DUNGEON[0], z: R.DUNGEON[1], dx: R.DUNGEON[2], dz: R.DUNGEON[3] },
    ARCADE: { x: R.ARCADE[0], z: R.ARCADE[1], dx: R.ARCADE[2], dz: R.ARCADE[3] },
    FOUNTAIN: { x: R.FOUNTAIN[0], z: R.FOUNTAIN[1], r: R.FOUNTAIN[2] },
    DOCK: { x1: R.DOCK[0], z1: R.DOCK[1], x2: R.DOCK[2], z2: R.DOCK[3] },
    RUINS: { x: R.RUINS[0], z: R.RUINS[1] }, SNOW: { x: R.SNOW[0], z: R.SNOW[1], r: R.SNOW[2] },
    solids: [], booths: [], rocks: [], treeCols: [], occluders: [], v58Props: [[R.WELL[0], R.WELL[1], 2.4]], scene: new THREE.Scene()
  };
  const W = { field };
  const win = { THREE, CPL: { W } };
  const sb = { window: win, console, Math, Date, Float32Array, Uint32Array, Object, Array, String, Number, Boolean, isFinite, isNaN, JSON, Error, parseInt, parseFloat };
  vm.createContext(sb);
  vm.runInContext(V152, sb, { filename: 'petland-v152-village-expand.js' });
  const V = win.VillageExpand;
  V.build(field.scene);
  const items = [];
  for (const k in V._state.batchItems) for (const it of V._state.batchItems[k]) items.push(Object.assign({ b: k }, it));
  const GROUND = /^(vGateThreshold|vGateForestBand|vGatePaver|vPaver|stepping|yard|mat|matStripe|gardenStone)$/;
  const ground = items.filter((it) => GROUND.test(it.kind) && (it.b === 'cyl' || it.b === 'box'));
  const top = (it) => it.y + it.sy / 2;
  function poly(it) {
    const ry = it.ry || 0, c = Math.cos(ry), s = Math.sin(ry);
    let pts;
    if (it.b === 'box') pts = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    else { pts = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; pts.push([0.5 * Math.cos(a), 0.5 * Math.sin(a)]); } }
    return pts.map(([lx, lz]) => { const x = lx * it.sx, z = lz * it.sz; return [it.x + x * c + z * s, it.z - x * s + z * c]; });
  }
  function satOverlap(A, B) {
    const axes = [];
    for (const Pg of [A, B]) for (let i = 0; i < Pg.length; i++) { const a = Pg[i], b = Pg[(i + 1) % Pg.length]; const ex = b[0] - a[0], ez = b[1] - a[1]; const l = Math.hypot(ex, ez) || 1; axes.push([-ez / l, ex / l]); }
    for (const [ax, az] of axes) {
      let amin = 1e9, amax = -1e9, bmin = 1e9, bmax = -1e9;
      for (const p of A) { const dd = p[0] * ax + p[1] * az; if (dd < amin) amin = dd; if (dd > amax) amax = dd; }
      for (const p of B) { const dd = p[0] * ax + p[1] * az; if (dd < bmin) bmin = dd; if (dd > bmax) bmax = dd; }
      if (amax <= bmin + 1e-4 || bmax <= amin + 1e-4) return false;
    }
    return true;
  }
  let coplanar = 0; const bad = [];
  for (let i = 0; i < ground.length; i++) for (let j = i + 1; j < ground.length; j++) {
    const a = ground[i], b = ground[j];
    if (a.zone !== b.zone) continue;
    if (Math.abs(top(a) - top(b)) > 0.02) continue;
    if (Math.hypot(a.x - b.x, a.z - b.z) > 6) continue;
    if (satOverlap(poly(a), poly(b))) { coplanar++; bad.push([a.kind, b.kind, +top(a).toFixed(3), +top(b).toFixed(3)]); }
  }
  ok('바닥 장식 전수 ' + ground.length + '개 — 같은 상면(Δtop ≤ 0.02)에서 겹치는 쌍 0 (이전 72쌍: 문턱 29·숲 띠 24·마당×디딤돌 16)', coplanar === 0 && ground.length >= 200, { coplanar, sample: bad.slice(0, 4) });
  const kinds = {};
  for (const it of ground) { const t = top(it); if (!(it.kind in kinds) || t < kinds[it.kind]) kinds[it.kind] = t; }
  const minTop = Math.min.apply(null, Object.values(kinds));
  ok('바닥 장식 최소 상면 높이 ' + minTop.toFixed(3) + 'm — 잔디(y=0) 대비 Δ ≥ 0.05', minTop >= 0.05, kinds);
  ok('대문 문턱 59 · 숲 경계 띠 48 인스턴스 수 유지(v152 계약)', items.filter((i) => i.kind === 'vGateThreshold').length === 59 && items.filter((i) => i.kind === 'vGateForestBand').length === 48);
}

/* ================================================================ [C] 들판 바닥 레이어 + camera.near + 하얀 풀잎 */
section('=== [C] 원인 2 — 들판 바닥 레이어 Z-fighting · camera.near · 하얀 풀잎(instGrass) 색 ===');
{
  ok('필드 카메라 near 0.1 → 0.5 (far 560 유지)', /const cam = new THREE\.PerspectiveCamera\(62, window\.innerWidth \/ window\.innerHeight, 0\.5, 560\);/.test(WORLD) && !/PerspectiveCamera\(62, window\.innerWidth \/ window\.innerHeight, 0\.1,/.test(WORLD));
  ok('잔디 기준면 polygonOffset(+1·+1) 으로 뒤로 밀기', /const grass = new THREE\.Mesh\(new THREE\.PlaneGeometry\(340, 340\), new THREE\.MeshStandardMaterial\(\{ map: gTex, roughness: 0\.96, envMapIntensity: 0\.35, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 \}\)\);/.test(WORLD));
  ok('광장 코블 — y 0.04 + polygonOffset(-1·-1)', /new THREE\.CircleGeometry\(12\.7, 64\), new THREE\.MeshStandardMaterial\(\{ map: W\.tex\.cobble, roughness: 0\.86, envMapIntensity: 0\.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 \}\)/.test(WORLD) && /cob\.position\.y = 0\.04;/.test(WORLD));
  ok('흙길 리본 — y 0.075 (코블 위 Δ0.035) · polygonOffset(-2·-2)', /polygonOffsetFactor: -2, polygonOffsetUnits: -2 \}\);\n  const curvePath/.test(WORLD) && /pos\.push\(pt\.x \+ nx \* ww, 0\.075, pt\.z \+ nz \* ww, pt\.x - nx \* ww, 0\.075, pt\.z - nz \* ww\);/.test(WORLD) && !/0\.035, pt\.z \+ nz \* ww/.test(WORLD));
  ok('결투장 바닥 — y 0.06 + polygonOffset(-1) (Δ0.06)', /arenaFloor\.position\.set\(22\.5, 0\.06, 7\.8\)/.test(WORLD) && /color: 0xe0b478, roughness: 0\.92, envMapIntensity: 0\.28, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 \}\)/.test(WORLD));
  ok('연못 물가 띠 y 0.06 · 연못 y 0.09 · 수련 y 0.12 (Δ ≥ 0.03 단계 분리)', /shore\.position\.set\(pd\.x, 0\.06, pd\.z\)/.test(WORLD) && /pond\.position\.set\(pd\.x, 0\.09, pd\.z\)/.test(WORLD) && /g\.position\.set\(pd\.x \+ lx, 0\.12, pd\.z \+ lz\)/.test(WORLD) && /g\.userData\.baseY = 0\.12;/.test(WORLD));
  ok('연못 셰이더 polygonOffset(-1) · shore polygonOffset(-1)', /side: THREE\.FrontSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,/.test(WORLD) && /color: 0xe7d9b2, roughness: 0\.96, envMapIntensity: 0\.2, polygonOffset: true/.test(WORLD));
  ok('룬링 y 0.11 · 비콘 링 0.12 / 0.11 (잔디·흙길·코블 위로 분리)', /runeRing\.position\.set\(RC\.x, 0\.11, RC\.z\)/.test(WORLD) && /ring\.position\.set\(x, 0\.12, z\)/.test(WORLD) && /ring2\.position\.set\(x, 0\.11, z\)/.test(WORLD));
  /* 높이 서열 — 실제 상수 파싱 */
  const hGrass = 0, hCob = num(WORLD, /cob\.position\.y = ([\d.]+);/);
  const hSand = num(WORLD, /pos\.push\(pt\.x \+ nx \* ww, ([\d.]+), pt\.z \+ nz \* ww/);
  const hArena = num(WORLD, /arenaFloor\.position\.set\(22\.5, ([\d.]+), 7\.8\)/);
  const hShore = num(WORLD, /shore\.position\.set\(pd\.x, ([\d.]+), pd\.z\)/);
  const hPond = num(WORLD, /pond\.position\.set\(pd\.x, ([\d.]+), pd\.z\)/);
  const hLily = num(WORLD, /g\.position\.set\(pd\.x \+ lx, ([\d.]+), pd\.z \+ lz\)/);
  const hRune = num(WORLD, /runeRing\.position\.set\(RC\.x, ([\d.]+), RC\.z\)/);
  const hBeacon = num(WORLD, /ring\.position\.set\(x, ([\d.]+), z\)/);
  const hBeacon2 = num(WORLD, /ring2\.position\.set\(x, ([\d.]+), z\)/);
  ok('들판 바닥 높이 서열 — 잔디 0 < 코블 ' + hCob + ' < 흙길 ' + hSand + ' · 결투장 ' + hArena + ' · 물가 ' + hShore + ' < 연못 ' + hPond + ' < 수련 ' + hLily + ' · 룬 ' + hRune + ' · 비콘 ' + hBeacon2 + '/' + hBeacon,
    [hCob, hSand, hArena, hShore, hPond, hLily, hRune, hBeacon, hBeacon2].every((v) => isFinite(v) && v > hGrass)
    && hCob - hGrass >= 0.039 && hSand - hCob >= 0.03 && hShore >= 0.055 && hPond - hShore >= 0.02 && hLily - hPond >= 0.02 && hBeacon2 > hSand && hBeacon > hBeacon2);
  /* 하얀 세모 = instGrass 풀잎 */
  ok('44579 하얀 뾰족 세모 = 들판 인스턴스 풀잎(bladeGeo Cone 0.08×0.52) — 색을 리니어 변환(convertSRGBToLinear)해 초록으로',
    /const bladeGeo = new THREE\.ConeGeometry\(0\.08, 0\.52, 3\)/.test(WORLD) && /const grassBladeCol = new THREE\.Color\(0x6fb84c\); try \{ if \(grassBladeCol\.convertSRGBToLinear\) grassBladeCol\.convertSRGBToLinear\(\); \} catch \(e\) \{\}/.test(WORLD) && /const windMat = new THREE\.MeshStandardMaterial\(\{ color: grassBladeCol/.test(WORLD) && !/MeshStandardMaterial\(\{ color: 0x7cc65a/.test(WORLD));
}

/* ================================================================ [D] 그림자 텍셀 스내핑 */
section('=== [D] 원인 3 — 태양 그림자 카메라 텍셀 스내핑 (달릴 때 10Hz 그림자 지글거림) ===');
{
  ok('W.snapShadowTarget / W._shadowSnapPoint 정의 · updateField 가 스냅 함수로 태양 위치 설정',
    /W\.snapShadowTarget = function\(sun, px, pz, ox, oy, oz\)\{/.test(WORLD) && /W\._shadowSnapPoint = _shadowSnapPoint;/.test(WORLD) && WORLD.indexOf('if (W.snapShadowTarget) W.snapShadowTarget(Fd.sun, p.x, p.z, sunOx, sunOy, sunOz);') > 0);
  /* 실제 코드 추출 후 실행 검증 */
  const m = WORLD.match(/function _shadowSnapPoint\([\s\S]*?\n\}/);
  ok('_shadowSnapPoint 실제 본문 추출', !!m);
  const snap = new Function('return (' + m[0] + ')')();
  const extent = 20, mapSize = 512, texel = extent * 2 / mapSize;   /* 모바일 mid 512 → 0.0781m */
  const ox = -22, oy = 26, oz = 14;
  const len = Math.hypot(ox, oy, oz), dx = ox / len, dy = oy / len, dz = oz / len;
  let rx = dz, rz = -dx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl;
  const ux = dy * rz, uy = dz * rx - dx * rz, uz = -dy * rx;
  /* 1) 스냅 결과는 자기 자신에 대해 멱등 */
  const p0 = snap(12.34, -45.67, ox, oy, oz, extent, mapSize);
  const p1 = snap(p0[0], p0[2], ox, oy, oz, extent, mapSize);
  ok('스냅 멱등 — snap(snap(p)) == snap(p) (오차 < 1e-9)', Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) < 1e-9, { p0, p1 });
  /* 2) 스냅 이동량은 빛의 접선 평면 위, 텍셀 반대각 이하 */
  const da = (p0[0] - 12.34) * rx + (p0[2] + 45.67) * rz, db = (p0[0] - 12.34) * ux + p0[1] * uy + (p0[2] + 45.67) * uz;
  const dlen = Math.hypot(p0[0] - 12.34, p0[1], p0[2] + 45.67);
  ok('스냅 이동량 ≤ 텍셀 반대각 ' + (texel * Math.SQRT1_2).toFixed(4) + 'm (실제 ' + dlen.toFixed(4) + 'm) · 이동분은 빛 축(r·u) 성분만(y=0 복원)',
    dlen <= texel * Math.SQRT1_2 + 1e-9 && Math.abs(da) <= texel / 2 + 1e-9 && Math.abs(db) <= texel / 2 + 1e-9 && Math.abs(p0[1]) < 1e-12);
  /* 3) 작은 이동(0.02m)에는 목표가 그대로 — 재렌더마다 텍셀 경계가 밀리지 않는다 */
  let sameCnt = 0; const N = 40; let prev = p0;
  for (let k = 1; k <= N; k++) { const q = snap(12.34 + k * 0.02, -45.67 + k * 0.011, ox, oy, oz, extent, mapSize); if (Math.hypot(q[0] - prev[0], q[2] - prev[2]) < 1e-9) sameCnt++; prev = q; }
  ok('한 텍셀 이내 미세 이동 ' + N + '스텝 중 ' + sameCnt + '회 목표 고정 (스냅 없으면 매 프레임 이동)', sameCnt >= N * 0.6, { sameCnt, texel: +texel.toFixed(4) });
  /* 4) 이동분은 정확히 텍셀 배수 — 경계에서만, 텍셀 단위로 뛴다 */
  let badStep = 0;
  prev = p0;
  for (let k = 1; k <= 60; k++) {
    const q = snap(12.34 + k * 0.05, -45.67, ox, oy, oz, extent, mapSize);
    const ddx = q[0] - prev[0], ddz = q[2] - prev[2]; const dl = Math.hypot(ddx, ddz);
    if (dl > 1e-9) { if (dl < texel * 0.5 || dl > texel * 2.0) badStep++; }   /* y=0 복원으로 수평 이동은 텍셀 0.5~2.0 범위 */
    prev = q;
  }
  ok('텍셀 경계에서만 이동 — 이동 프레임은 텍셀 0.5~2.0배(≈0.04~0.16m) 도약 · 미세 이동은 고정', badStep === 0, { badStep });
  /* 5) 해상도 512/1024/2048 모두 유한 · far 위치와 무관하게 계산 가능 · 태양 도는 하루 시간대 전수 */
  let allFinite = true, worst = 0; const worstBy = {};
  for (const ms of [512, 1024, 2048]) {
    const tex = extent * 2 / ms; let mo = 0;
    for (let tt = 0; tt < 1; tt += 0.05) {
      const sa = (tt - 0.30) * Math.PI * 2; const sox = -22 * Math.cos(sa) + 14 * Math.sin(sa), soz = 22 * Math.sin(sa) + 14 * Math.cos(sa), soy = 26 * (0.82 + 0.18 * Math.max(0, Math.cos(sa)));
      const q = snap(40 * Math.cos(tt * 6.2), 40 * Math.sin(tt * 6.2), sox, soy, soz, extent, ms);
      if (!q.every(isFinite)) allFinite = false;
      const off = Math.hypot(q[0] - 40 * Math.cos(tt * 6.2), q[2] - 40 * Math.sin(tt * 6.2)); if (off > mo) mo = off;
    }
    worstBy[ms] = +mo.toFixed(4); if (mo > worst) worst = mo;
    if (!(mo <= tex * 1.21 + 1e-6)) allFinite = false;   /* 빛 축 스냅 + y=0 복원 이동 상한(1 + |u_h| ≈ 1.21 텍셀) */
  }
  ok('하루 시간 전수(0..1) × 해상도 512/1024/2048 — 전부 유한 · 오프셋 ≤ 텍셀 1.21배', allFinite, worstBy);
  /* 6) snapShadowTarget — 태양 방향 벡터가 원래 오프셋과 정확히 같다 + target 이 스냅점 */
  const fakeSun = { shadow: { camera: { left: -20, right: 20, top: 20, bottom: -20 }, mapSize: { x: 512, y: 512 } }, position: { x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, target: { position: { set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, updateMatrixWorld() {} } };
  const sm = WORLD.match(/W\.snapShadowTarget = function\(sun, px, pz, ox, oy, oz\)\{[\s\S]*?\n\};/);
  const sb2 = { W: { _shadowSnapPoint: snap }, _shadowSnapPoint: snap };
  let sunOk = false, sunDetail = null;
  try {
    vm.createContext(sb2);
    vm.runInContext(sm[0], sb2);
    const r = sb2.W.snapShadowTarget(fakeSun, 30.2, -12.7, ox, oy, oz);
    const dir = [fakeSun.position.x - fakeSun.target.position.x, fakeSun.position.y - fakeSun.target.position.y, fakeSun.position.z - fakeSun.target.position.z];
    sunOk = !!r && Math.hypot(dir[0] - ox, dir[1] - oy, dir[2] - oz) < 1e-9 && Math.abs(fakeSun.target.position.x - r[0]) < 1e-9 && Math.abs(fakeSun.target.position.z - r[2]) < 1e-9;
    sunDetail = { r: r.map((v) => +v.toFixed(3)), dir: dir.map((v) => +v.toFixed(3)) };
  } catch (e) { sunDetail = String(e); }
  ok('snapShadowTarget — target=스냅점 · (sun − target) = 원래 태양 오프셋 그대로(방향 왜곡 0)', sunOk, sunDetail);
}

/* ================================================================ [E] 등불 PointLight 풀링 */
section('=== [E] 원인 4 — 등불 PointLight 2개 풀링 히스테리시스(±4m) + 페이드(lerp) ===');
{
  ok('상수 — 교체 여유 4.0m · 카메라 밖 즉시 교체 18.0m · 페이드 속도 10/s', /var POOL_SWAP_MARGIN = 4\.0, POOL_OUT_RANGE = 18\.0, POOL_FADE_RATE = 10;/.test(V163));
  ok('예전 매 프레임 최근접 2곳 재선정(b1/b2) 제거 · poolSlots 상태 추가', !/var b1 = -1, b2 = -1, d1 = 1e18, d2 = 1e18;/.test(V163) && /poolSlots: null/.test(V163) && /state\.poolSlots = null;/.test(V163));
  ok('applyLighting(st, t, player, dt) — tick 이 dt 를 전달', /function applyLighting\(st, t, player, dt\)/.test(V163) && /applyLighting\(st, t, p, d\);/.test(V163));
  /* 실제 applyLighting 본문을 추출해 격리 실행 */
  const i0 = V163.indexOf('var POOL_SWAP_MARGIN');
  const i1 = V163.indexOf('/* ================================================================ 6) 말풍선');
  ok('applyLighting 실제 본문 추출', i0 > 0 && i1 > i0);
  const block = V163.slice(i0, i1);
  const mkLight = () => ({ position: { x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, intensity: 0, distance: 8.5, visible: false });
  const lights = [mkLight(), mkLight()];
  const sandbox = {
    Math, isFinite, LAMP_COLOR: 0xFFD080, LAMP_COLOR_DAY: 0xFFCF7A,
    D: { W: { field: { lampMats: [], lampGlows: [] } } },
    state: { lampMat: null, lampIntensityNow: 0, lamps: [{ x: 0, y: 2, z: 0 }, { x: 10, y: 2, z: 0 }, { x: 20, y: 2, z: 0 }, { x: 0, y: 2, z: 30 }], pool: lights, poolSlots: null, poolActive: 0 }
  };
  vm.createContext(sandbox);
  vm.runInContext(block + '\n;this.__apply = applyLighting;', sandbox);
  const apply = sandbox.__apply;
  const night = { warmth: 1, poolIntensity: 1.25, glowOpacity: 0.62, lampIntensity: 2.05 };
  const day = { warmth: 0, poolIntensity: 0, glowOpacity: 0.05, lampIntensity: 0.5 };
  const posOf = (l) => [l.position.x, l.position.z];
  /* 1) 낮 → 꺼짐 */
  for (let k = 0; k < 10; k++) apply(day, k * 0.05, { x: 0, z: 0 }, 0.05);
  ok('낮 — 풀링 등불 2개 모두 OFF (intensity 0 · visible false · poolActive 0)', lights.every((l) => l.intensity === 0 && l.visible === false) && sandbox.state.poolActive === 0);
  /* 2) 밤 시작 — 첫 점등은 즉시(기존 밝기 계약 유지), 최근접 2곳 = (0,0)·(10,0) */
  apply(night, 0.05, { x: 0, z: 0 }, 0.05);
  ok('밤 첫 점등 — 즉시 최근접 2곳(0,0)·(10,0) · intensity 1.15~1.25 · visible true', lights.every((l) => l.visible) && lights.every((l) => l.intensity > 1.0 && l.intensity <= 1.26) && Math.abs(lights[0].position.x) < 1e-9 && Math.abs(lights[1].position.x - 10) < 1e-9, lights.map((l) => [l.position.x, +l.intensity.toFixed(3)]));
  /* 3) ±4m 히스테리시스: (0→10) 중간(3.5) 에서는 등불 교체 없음 */
  const beforeLamps = sandbox.state.poolSlots.map((s) => s.lamp);
  let changed = false, prevI = lights.map((l) => l.intensity);
  for (let k = 1; k <= 10; k++) {
    const px = k * 0.35;   /* 0.35 → 3.5m */
    apply(night, 0.05 + k * 0.05, { x: px, z: 0 }, 0.05);
    if (sandbox.state.poolSlots.some((s, si) => s.lamp !== beforeLamps[si])) changed = true;
    for (let li = 0; li < 2; li++) if (Math.abs(lights[li].intensity - prevI[li]) > 0.2) changed = true;
    prevI = lights.map((l) => l.intensity);
  }
  ok('±4m 히스테리시스 — 등불 중간(3.5m)까지 교체 0 · intensity 급변 0', !changed, { lamps: sandbox.state.poolSlots.map((s) => s.lamp) });
  /* 4) 4m 넘게 더 가까워지면(x=14 부근, 등불0 보다 등불2 가 4m+ 가까움) 페이드아웃 → 교체 → 페이드인. 단 한 프레임도 '밝은 채 순간이동' 없음 */
  let teleportLit = 0, maxJump = 0, swapSeen = false, fadeOutSeen = false;
  prevI = lights.map((l) => l.intensity); let prevPos = lights.map(posOf);
  for (let k = 1; k <= 150; k++) {
    const px = 3.5 + k * 0.1;   /* 60fps(dt 0.02) 로 3.5 → 18.5m — 등불 10m·20m 를 지난다 */
    apply(night, 0.6 + k * 0.02, { x: px, z: 0 }, 0.02);
    const cur = lights.map((l) => l.intensity), curPos = lights.map(posOf);
    for (let li = 0; li < 2; li++) {
      const moved = Math.hypot(curPos[li][0] - prevPos[li][0], curPos[li][1] - prevPos[li][1]);
      const di = Math.abs(cur[li] - prevI[li]); if (di > maxJump) maxJump = di;
      if (moved > 0.5 && prevI[li] > 0.05) teleportLit++;        /* 밝은 상태에서 좌표가 튀면 팝 */
      if (cur[li] < prevI[li] - 0.01) fadeOutSeen = true;
    }
    if (sandbox.state.poolSlots.some((s) => s.lamp === 2)) swapSeen = true;
    prevI = cur; prevPos = curPos;
  }
  ok('등불 교체 — 페이드아웃 확인 · 밝은 채 순간이동 ' + teleportLit + '회(0이어야 함) · 60fps 프레임 최대 intensity 변화 ' + maxJump.toFixed(3) + ' (≤0.35) · 새 등불(20m) 배정 ' + swapSeen,
    teleportLit === 0 && fadeOutSeen && swapSeen && maxJump <= 0.35, { teleportLit, fadeOutSeen, swapSeen, maxJump: +maxJump.toFixed(3) });
  /* 5) 충분히 지나면 다시 밝아진다(페이드인 완료) — 18.5m 지점 최근접 2곳 = 등불1(10)·등불2(20) */
  for (let k = 0; k < 75; k++) apply(night, 3.6 + k * 0.02, { x: 18.5, z: 0 }, 0.02);
  const xs = lights.map((l) => l.position.x).sort((a, b) => a - b);
  ok('교체 후 페이드인 완료 — 새 최근접 2곳(10,0)·(20,0) 에서 intensity > 1.0', lights.every((l) => l.visible && l.intensity > 1.0) && Math.abs(xs[0] - 10) < 1e-9 && Math.abs(xs[1] - 20) < 1e-9, lights.map((l) => [l.position.x, +l.intensity.toFixed(3)]));
  /* 6) 먼 순간이동(현재 두 등불 모두 18m 밖 = 화면 밖) — 페이드 없이 즉시 교체(팝 0) */
  apply(night, 5.2, { x: 2, z: 29 }, 0.05);
  const zs = lights.map((l) => l.position.z).sort((a, b) => a - b);
  ok('18m 밖 순간이동 — 한 틱 만에 새 최근접 등불(0,30)·(0,0)로 즉시 교체 · 밝기 유지', lights.every((l) => l.visible && l.intensity > 1.0) && zs[1] === 30 && zs[0] === 0, lights.map((l) => [l.position.x, l.position.z, +l.intensity.toFixed(3)]));
  /* 7) 기존 v163 계약 테스트 통과(회귀 0) */
  const r163 = spawnSync(NODE_BIN, [P('tests/v163-village-life.test.js')], { encoding: 'utf8' });
  const out163 = (r163.stdout || '') + (r163.stderr || '');
  ok('기존 v163-village-life.test.js 회귀 — PASS 105 · FAIL 0', r163.status === 0 && /PASS 105 · FAIL 0/.test(out163), out163.split('\n').slice(-3).join(' | '));
}

console.log('\n================================');
console.log('v171 flicker fix: PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exit(1); }
console.log('ALL PASS');
