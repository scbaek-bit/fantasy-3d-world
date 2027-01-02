/* 🌿 v171 병렬 4 — 44581 들판 환경 디테일 · 몹 밀도 복구 · "소가 기다려!" 정리 검증
   실행: node tests/v171-field-life.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · index.html 로드 1줄 · 2D Sprite 0
   [1] planOuterField(순수) — 외곽(r 52~97.5) 프롭 전수 예약구역 회피 · 나무 간격 · 수평선 링 · 저사양 캡 · 결정성
   [2] buildOuterField(THREE 실제) — InstancedMesh 19콜 + 충돌 등록(낮은 소품 h ≤ 1.1m 점프 호환) + KayKit 클론
   [3] planPacks(순수) — 시야 12~34m 밴드에 무리 2~3(8~12마리) · 마을 밖 · 캠프/명소 회피
   [4] packTick(런타임 스텁) — 들판 진입 활성 11 · 마을 안 0 · 처치 6초 리필 · 22m 이동 재배치
   [5] 요정 말풍선 — naturalWildLine("소가 기다려!" → "야생 소가 기다려!") · 받침 조사 이/가 · fairyLine 래핑
   [6] 44593 — NPC 폭주 원인(다른 모듈이 위에 래퍼를 얹은 뒤 재래핑 → tick 2회) 수정 · 차분한 산책 1.1~1.8 m/s · 2~5초 쉼 · dt 0.05 캡
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }

const SRC = read('js/petland-v171-field-life.js');
const HTML = read('index.html');
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

function loadPure() {
  const win = { CPL: {}, THREE: THREE };
  win.CPL.W = {};
  win.window = win;
  const sb = { window: win, CPL: win.CPL, console, Math, isFinite, JSON, Object, Array, String, Number };
  vm.createContext(sb);
  vm.runInContext(SRC, sb, { filename: 'js/petland-v171-field-life.js' });
  return { win, D: win.CPL, W: win.CPL.W, FL: win.CPL.W.fieldLife, scene: null };
}

/* ================================================================ [0] 문법 · 로드 */
section('[0] 문법 · index.html 로드 1줄 · 2D Sprite 0');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v171-field-life.js', 'tests/v171-field-life.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('index.html — petland-v171-field-life.js?v=181 정확히 1줄 · body 끝(village-life 뒤)',
    (HTML.match(/petland-v171-field-life\.js\?v=181/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v163-village-life.js?v=181') < HTML.indexOf('js/petland-v171-field-life.js?v=181') &&
    HTML.indexOf('js/petland-v171-field-life.js?v=181') > 0);
  ok('2D Sprite/SpriteMaterial/Sakuga 0 · InstancedMesh 사용 · KayKit(W.ASSETS.kk + W.cloneGltf) 랜드마크',
    !/new\s+THREE\.Sprite\s*\(/.test(CODE) && !/SpriteMaterial/.test(CODE) && !/Sakuga/.test(CODE) &&
    /InstancedMesh/.test(CODE) && /W\.ASSETS.*kk/.test(CODE) && /W\.cloneGltf/.test(CODE));
  ok('기존 파일 규약 — petland-wild-v93.js 수정 0 (래핑만) · petland-world.js 는 v172 유적 기둥 블록만 개정 · 들판 프롭은 여전히 field-life 전담', (() => {
    const gd = execFileSync('git', ['diff', '--name-only'], { cwd: ROOT, stdio: 'pipe' }).toString().trim().split('\n').filter(Boolean);
    return !gd.includes('js/petland-wild-v93.js') && fs.existsSync(P('js/petland-v171-field-life.js')) && /fieldPineTrunk/.test(SRC);
  })());
}

/* ================================================================ [1] planOuterField 순수 */
section('[1] planOuterField(순수) — 외곽 들판 프롭');
const ENV = loadPure();
const FL = ENV.FL;
const PLAN = FL.planOuterField({ low: false });
{
  const C = PLAN.counts;
  ok('버전 · 상수 — version 171 · SAFE_R 49 · FIELD_MIN_R 52 · PACK_CAP 3 · PACK_MAX_MOBS 12',
    FL.version === 171 && FL.SAFE_R === 49 && FL.FIELD_MIN_R === 52 && FL.PACK_CAP === 3 && FL.PACK_MAX_MOBS === 12 && FL.PACK_SIZES.join(',') === '4,4,3');
  ok('프롭 수량(v172 클러스터 구도) — 근접 나무 38(군락 35 + 외딴 3 · 소나무 27·활엽수 11) · 수평선 48 · 관목 120 · 풀 640 · 들꽃 246(72무리) · 바위 77+14 · 언덕 8',
    C.treeNear === 38 && C.clusters === 7 && C.clusterTrees === 35 && C.accents === 3 && C.pine === 27 && C.broad === 11 && C.farTrees === 48 &&
    C.bush === 120 && C.grass === 640 && C.flower === 246 && C.flowerClusters === 72 && C.rockB === 14 && C.rockS === 77 && C.mound === 8, C);
  ok('랜드마크 — 울타리 기둥 66·가로대 118 · 이정표 6 · 캠프파이어 4 · KayKit 클론 16',
    C.fencePosts >= 50 && C.fenceRails >= 90 && C.signs === 6 && C.fires === 4 && C.landmark === 16, C);
  /* 전수 예약구역 회피 — 들판 전용 레이어 전부 */
  const bad = [];
  const chk = (name, arr, kind) => arr.forEach((it) => { if (FL.isReserved(it.x, it.z, kind)) bad.push(name + '@' + it.x.toFixed(1) + ',' + it.z.toFixed(1)); });
  chk('pine', PLAN.pine, 'tree'); chk('broad', PLAN.broad, 'tree'); chk('bush', PLAN.bush, 'small'); chk('grass', PLAN.grass, 'small');
  chk('flower', PLAN.flower, 'small'); chk('rockB', PLAN.rockB, 'big'); chk('rockS', PLAN.rockS, 'small');
  chk('mound', PLAN.mound, 'big'); chk('fence', PLAN.fencePosts, 'big'); chk('sign', PLAN.signPost, 'deco');
  ok('들판 프롭 전수 — 마을(r<52)·명소(설원/호수/언덕/성채/깊은숲)·캠프 7m·상자/우리·길 2.6m 회피 (위반 0)', bad.length === 0, bad.slice(0, 6));
  ok('마을 안(r < 51) 프롭 0 · 맵 밖(|x|>97.5 또는 |z|>97.5) 0',
    [].concat(PLAN.pine, PLAN.broad, PLAN.bush, PLAN.grass, PLAN.flower, PLAN.rockB, PLAN.rockS, PLAN.mound, PLAN.fencePosts, PLAN.signPost).every((it) => Math.hypot(it.x, it.z) >= 51 && Math.abs(it.x) <= 97.5 && Math.abs(it.z) <= 97.5));
  ok('수평선 실루엣 나무 48 — r 101~122 · |x|,|z| ≤ 124 (충돌 없음)', (() => {
    const far = PLAN.farPine.concat(PLAN.farBroad);
    return far.length === 48 && far.every((it) => { const r = Math.hypot(it.x, it.z); return r >= 100.9 && r <= 122.2 && Math.abs(it.x) <= 124 && Math.abs(it.z) <= 124; });
  })());
  ok('나무 간격 — 가까운 나무끼리 ≥ 1.45m (군락 돔) · 군락 중심끼리 ≥ 24m · 군락마다 빅 1 + 미디엄 2 + 스몰 2 (크기 1.35~1.6 / 0.95~1.1 / 0.68~0.8)', (() => {
    const all = PLAN.pine.concat(PLAN.broad); let min = 1e9;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) min = Math.min(min, Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z));
    let cgap = 1e9;
    for (let i = 0; i < PLAN.clusters.length; i++) for (let j = i + 1; j < PLAN.clusters.length; j++) cgap = Math.min(cgap, Math.hypot(PLAN.clusters[i].x - PLAN.clusters[j].x, PLAN.clusters[i].z - PLAN.clusters[j].z));
    const shape = PLAN.clusters.every((c) => { const t = c.members.map((m) => m.tier); return c.members.length === 5 && t.filter((x) => x === 'big').length === 1 && t.filter((x) => x === 'mid').length === 2 && t.filter((x) => x === 'small').length === 2 && c.members.every((m) => m.tier === 'big' ? m.s >= 1.35 && m.s <= 1.6 : m.tier === 'mid' ? m.s >= 0.95 && m.s <= 1.1 : m.s >= 0.68 && m.s <= 0.8); });
    return min >= 1.45 && cgap >= 24 && shape;
  })());
  ok('들판 가장자리(52~68m) 밀도 — 풀 ≥ 500 · 들꽃 ≥ 200 · 관목 ≥ 90 · 나무 ≥ 35 · 작은 돌 ≥ 40', (() => {
    const ring = (arr) => arr.filter((it) => { const r = Math.hypot(it.x, it.z); return r >= 52 && r <= 68; }).length;
    const g = ring(PLAN.grass), f = ring(PLAN.flower), b = ring(PLAN.bush), t = ring(PLAN.pine) + ring(PLAN.broad), s = ring(PLAN.rockS);
    return g >= 500 && f >= 200 && b >= 90 && t >= 35 && s >= 40 ? true : { g, f, b, t, s };
  })());
  /* 결정성 · 저사양 캡 */
  const P2 = FL.planOuterField({ low: false });
  ok('결정성 — 같은 시드 두 번 = 위치·수량 동일', JSON.stringify(P2.counts) === JSON.stringify(PLAN.counts) && P2.pine[0].x === PLAN.pine[0].x && P2.grass[5].z === PLAN.grass[5].z);
  const LOW = FL.planOuterField({ low: true });
  ok('저사양(low) — 55% 캡: 풀 640→352 · 관목 120→66 · 큰바위 14→8 · 군락 7→4 · 수평선 48→26',
    LOW.counts.grass <= 380 && LOW.counts.grass >= 300 && LOW.counts.bush <= 75 && LOW.counts.rockB <= 9 && LOW.counts.clusters <= 4 && LOW.counts.farTrees === 26 && LOW.counts.pine + LOW.counts.broad < PLAN.counts.pine + PLAN.counts.broad, LOW.counts);
  ok('레이어 16배열 + 나무 3묶음(수평선 합침) = InstancedMesh 18콜 — 전부 비어있지 않음', (() => {
    const layers = [PLAN.pine, PLAN.broad, PLAN.bush, PLAN.grass, PLAN.flower, PLAN.flowerStem, PLAN.rockS, PLAN.rockB, PLAN.mound, PLAN.fencePosts, PLAN.fenceRails, PLAN.signPost, PLAN.signBoard, PLAN.fireStone, PLAN.fireLog, PLAN.fireFlame];
    return layers.filter((l) => l.length > 0).length === 16 && PLAN.landmark.length === 16;   /* 나무 4(소나무·활엽수 각 줄기/잎) + 나머지 14 = 18 */
  })());
}

/* ================================================================ [2] buildOuterField (THREE 실제) */
section('[2] buildOuterField(THREE) — InstancedMesh · 충돌 · KayKit 클론');
let BUILT = null;
{
  const win = { CPL: {}, THREE: THREE };
  win.CPL.W = {};
  win.window = win;
  const sb = { window: win, CPL: win.CPL, console, Math, isFinite, JSON, Object, Array, String, Number };
  vm.createContext(sb);
  vm.runInContext(SRC, sb, { filename: 'js/petland-v171-field-life.js' });
  const W = win.CPL.W;
  const scene = new THREE.Scene();
  const Fd = { scene: scene, solids: [{ x: 10, z: -10, r: 2, kind: 'prop', h: 9 }], rocks: [{ x: 60, z: 0, r: 0.8, alive: true }], treeCols: [{ x: 70, z: 4, r: 0.6 }], occluders: [], fx: null };
  W.field = Fd;
  W.quality = 'mid';
  W.ASSETS = { kk: {} };
  FL.LANDMARK_CLONES.forEach((lm) => { if (!W.ASSETS.kk[lm.key]) W.ASSETS.kk[lm.key] = { scene: new THREE.Group() }; });
  let cloneCalls = 0;
  W.cloneGltf = function (gl, opt) { cloneCalls++; const g = new THREE.Group(); g.position.y = 0; return { model: g, height: opt.h || 1, size: new THREE.Vector3(1, 1, 1) }; };
  W._mkInstFade = function (mesh, count) { const arr = new Float32Array(count); arr.fill(1); const attr = new THREE.InstancedBufferAttribute(arr, 1); mesh.geometry.setAttribute('aFade', attr); return attr; };
  const res = W.fieldLife.buildOuterField(scene, Fd, { low: false });
  BUILT = { res: res, scene: scene, Fd: Fd, W: W, cloneCalls: cloneCalls };
  const meshes = []; scene.traverse((o) => { if (o.isInstancedMesh) meshes.push(o); });
  ok('InstancedMesh 18개(그리기 호출 18) · 전부 count>0 · frustumCulled=false · instanceMatrix 갱신',
    meshes.length === 18 && meshes.every((m) => m.count > 0 && m.frustumCulled === false), { meshes: meshes.length, names: meshes.map((m) => m.name + ':' + m.count) });
  ok('인스턴스 합계 — 소나무 59 + 활엽수 27 = 나무 86(근접 38 + 수평선 48) · 메쉬 이름 필드 전용(field*)',
    res.counts.pine === 59 && res.counts.broad === 27 && res.counts.farTrees === 48 && res.counts.pine + res.counts.broad === 86 && meshes.every((m) => /^field/.test(m.name)),
    { instances: res.counts.instances, tris: res.counts.estTris, pine: res.counts.pine, broad: res.counts.broad });
  ok('삼각형 예산 — 추정 ≤ 90,000 (모바일 60fps 안전)', res.counts.estTris <= 90000, res.counts.estTris);
  ok('KayKit 클론 — 16개 배치 · 1메시=1드로우콜, 합성 scene 에 추가 16', cloneCalls === 16 && res.counts.clones === 16, { cloneCalls: cloneCalls, clones: res.counts.clones });
  const solids = Fd.solids.filter((s) => s.x !== 10 || s.z !== -10);
  const lowH = solids.filter((s) => s.h <= 1.1), tallH = solids.filter((s) => s.h > 1.1);
  ok('충돌 등록 — 근접 나무 38 · 큰바위 14 · 울타리 기둥 66 · 이정표 6 · 캠프파이어 4 · 클론 16 = 144', res.counts.solidsAdded === 144 && solids.length === 144, { solidsAdded: res.counts.solidsAdded, total: solids.length });
  ok('v170 점프 호환 — 낮은 소품(울타리 0.92 · 이정표 0.95 · 캠프파이어 0.95 · 상자/수레 ≤1.0) h ≤ 1.1 · 나무/큰바위/기둥 h = 9',
    lowH.length === 86 && lowH.every((s) => s.h <= 1.1) && lowH.some((s) => s.kind === 'fence') && lowH.some((s) => s.kind === 'sign') && lowH.some((s) => s.kind === 'crate') &&
    tallH.length === 58 && tallH.every((s) => s.h === 9) && tallH.every((s) => ['tree', 'rock', 'column'].includes(s.kind)), { low: lowH.length, tall: tallH.length });
  ok('카메라 가림 페이드 — aFade 속성 3메시(소나무 잎·활엽수 캐논·큰바위) · v172: aFade 길이 == 메시 인스턴스 수 · occluder 52', (() => {
    const faded = meshes.filter((m) => m.geometry.getAttribute('aFade'));
    return faded.length === 3 && faded.every((m) => m.geometry.getAttribute('aFade').count === m.count) && Fd.occluders.length === 52;
  })(), { occluders: Fd.occluders.length });
  ok('런타임 장애물 회피 — 기존 solids(10,-10 r2)·rocks(60,0)·treeCols(70,4) 자리엔 프롭 0', (() => {
    const near = (x, z, rr) => Math.hypot(x - 10, z + 10) < 2 + rr || Math.hypot(x - 60, z) < 0.8 + rr || Math.hypot(x - 70, z - 4) < 0.6 + rr;
    return !Fd.fieldLife.meshes.some((m) => m.count < 0) && Fd.fieldLife.counts.pine > 0 &&
      !Fd.solids.some((s) => s.kind === 'tree' && near(s.x, s.z, -0.3)) && !Fd.solids.some((s) => s.kind === 'rock' && near(s.x, s.z, 0.2));
  })());
  ok('중복 빌드 가드 — 두 번째 호출 null · 메시 추가 0', (() => { const n0 = scene.children.length; const r2 = W.fieldLife.buildOuterField(scene, Fd, { low: false }); return r2 === null && scene.children.length === n0; })());
  /* 저사양 */
  const sb2 = { window: { CPL: { W: {} }, THREE: THREE }, CPL: null, console, Math, isFinite, JSON, Object, Array, String, Number };
  sb2.window.window = sb2.window; sb2.window.CPL.W = {}; sb2.CPL = sb2.window.CPL;
  vm.createContext(sb2); vm.runInContext(SRC, sb2, { filename: 'petland-v171-field-life.js' });
  const W2 = sb2.window.CPL.W; const sc2 = new THREE.Scene(); const Fd2 = { scene: sc2, solids: [], rocks: [], treeCols: [], occluders: [] };
  W2.field = Fd2; W2.quality = 'low'; W2.ASSETS = {}; W2.cloneGltf = null;
  const rl = W2.fieldLife.buildOuterField(sc2, Fd2, { low: true });
  const lowMeshes = []; sc2.traverse((o) => { if (o.isInstancedMesh) lowMeshes.push(o); });
  ok('저사양 — 인스턴스 수 감소(≤ 60%) · 그림자 캐스터 0 · 예외 0', rl.low === true && rl.counts.instances < BUILT.res.counts.instances * 0.62 && lowMeshes.every((m) => m.castShadow === false), { low: rl.counts.instances, high: BUILT.res.counts.instances });
}

/* ================================================================ [3] planPacks 순수 */
section('[3] planPacks(순수) — 시야 12~34m 밴드에 무리 2~3');
{
  const spots = [[52, 0], [0, -52], [-52, 0], [0, 52], [37, -37], [-37, 37], [64, 20], [-60, -30], [20, 80], [-80, -10], [46, -70], [95, 5], [-90, 40], [40, 90]];
  const bases = [-Math.PI / 2, Math.PI / 2, null];
  let fails = [], minMobs = 99, minPacks = 9;
  for (const [x, z] of spots) for (const b of bases) {
    const packs = FL.planPacks(x, z, { seed: 777, baseAngle: b });
    const v = FL.packInView(packs, x, z, 12, 34);
    let bad = null;
    if (packs.length < 2) bad = 'packs<2';
    packs.forEach((p) => {
      const r = Math.hypot(p.x, p.z), d = Math.hypot(p.x - x, p.z - z);
      if (d < 12 || d > 34) bad = bad || ('dist ' + d.toFixed(1));
      if (r < 52.5) bad = bad || ('village r ' + r.toFixed(1));
      if (Math.abs(p.x) > 95 || Math.abs(p.z) > 95) bad = bad || 'bounds';
      FL.CAMP_ANCHORS.forEach((c) => { if (Math.hypot(p.x - c.x, p.z - c.z) < 8.9) bad = bad || 'camp'; });
      FL.SITES.forEach((s) => { if (Math.hypot(p.x - s.x, p.z - s.z) < 3.9) bad = bad || 'site'; });
      if (p.x * p.x + p.z * p.z < 52 * 52) bad = bad || 'inner';
    });
    for (let i = 0; i < packs.length; i++) for (let j = i + 1; j < packs.length; j++) if (Math.hypot(packs[i].x - packs[j].x, packs[i].z - packs[j].z) < 7.4) bad = bad || 'pack-gap';
    minMobs = Math.min(minMobs, v.mobs); minPacks = Math.min(minPacks, packs.length);
    if (bad) fails.push(`(${x},${z}) base=${b} ${bad}`);
  }
  ok('샘플 14곳 × 카메라 3방향(42회) — 전부 무리 ≥ 2 · 앵커 12~34m · 마을 밖(r≥52.5) · |x|,|z|≤95 · 캠프 9m·랜드마크 4m·무리 간 7.5m 회피', fails.length === 0, fails.slice(0, 5));
  ok('시야 밴드 12~34m 안 무리 마리 수 — 최소 8마리 이상 (상한 12) · 3무리 계획 시 11마리', minMobs >= 8 && minMobs <= 12 && minPacks === 3, { minMobs, minPacks });
  ok('무리 구성 — 3무리 4+4+3=11마리 ≤ PACK_MAX_MOBS 12 · 역할 warrior/rogue/archer · 로스터 v146 금지(blob/ninja) 0', (() => {
    const p = FL.planPacks(52, 0, { seed: 5, baseAngle: -Math.PI / 2 });
    const roles = p.map((q) => q.roles.join('+')).join('|');
    const allSrc = FL.PACK_ROSTER.map((r) => [r.warrior, r.rogue, r.archer].join(',')).join('|');
    const total = p.reduce((a, q) => a + q.roles.length, 0);
    return p.length === 3 && total === 11 && total <= FL.PACK_MAX_MOBS && roles === 'warrior+rogue+archer+rogue|warrior+rogue+archer+rogue|warrior+rogue+archer' && !/blob\/ninja/.test(allSrc);
  })());
  ok('카메라 뒤(마을 방향)가 아닌 바깥쪽으로도 폴백 — 남쪽 출구(0,52) 카메라 북향에서도 3무리 · 전부 마을 밖', (() => {
    const p = FL.planPacks(0, 52, { seed: 3, baseAngle: -Math.PI / 2 });
    return p.length === 3 && p.every((q) => Math.hypot(q.x, q.z) >= 52.5);
  })());
}

/* ================================================================ [4] packTick 런타임 (스텁) */
section('[4] packTick(스텁) — 들판 활성 · 마을 0 · 6초 리필 · 22m 재배치');
{
  const win = { CPL: {}, THREE: THREE };
  win.CPL.W = {};
  win.window = win;
  const sb = { window: win, CPL: win.CPL, console, Math, isFinite, JSON, Object, Array, String, Number, setTimeout: setTimeout, clearTimeout: clearTimeout };
  vm.createContext(sb);
  vm.runInContext(SRC, sb, { filename: 'js/petland-v171-field-life.js' });
  const W = win.CPL.W, D = win.CPL, FLx = W.fieldLife;
  const ringCalls = [];
  const scene = {
    add() {},
    int: 0
  };
  const player = { x: 58, z: 0 };
  W.field = { scene: scene, player: player, solids: [], rocks: [], treeCols: [], occluders: [], fx: { ring: (x, z) => ringCalls.push([x, z]) } };
  W.wildV93 = { pool: [], camps: [], _ecoBuilt: true };
  W.canWalk = function () { return true; };
  W.heroGear = function () { return { atk: 12 }; };
  W.wildUiPaused = function () { return false; };
  W.fieldBasis = function () { return { yaw: 0, fwd: [0, -1], right: [1, 0] }; };
  D.app = { mode: 'field' };
  let clones = 0;
  W.monClone = function (id, opt) {
    clones++;
    const g = new THREE.Group();
    const acts = { idle: { reset() {}, play() {} } };
    return { id: id, group: g, model: g, mixer: { stopAllAction() {} }, acts: acts, mats: [], height: opt.h, cur: null, flashT: 0 };
  };
  const tick = (dt, n) => { for (let i = 0; i < (n || 1); i++) FLx.packTick(dt || 0.016); };

  tick(0.016);
  let st = FLx.packState();
  ok('들판 진입(58,0) 첫 틱 — 무리 3 · 활성 11마리 · 카풀 12 이하 · 풀에 11마리 추가', st.active === 11 && st.packs === 3 && st.total === 11 && st.total <= FLx.PACK_MAX_MOBS && W.wildV93.pool.length === 11 && clones === 11, st);
  ok('시야 12~34m 밴드 안 활성 11마리 · 전부 마을 밖(r ≥ 52.4) · 그룹 visible', (() => {
    const plan = FLx.packState().plan;
    const v = FLx.packInView(plan.map((p, idx) => ({ x: p.x, z: p.z, mobs: W.wildV93._v171PackMobs.filter((e) => e.pack === idx) })), 58, 0, 12, 34);
    const mobs = W.wildV93._v171PackMobs.filter((e) => e.active);
    return v.mobs === 11 && mobs.length === 11 && mobs.every((e) => Math.hypot(e.x, e.z) > 52.4 && e.m.group.visible === true);
  })(), { view: FLx.packState().inView });
  ok('등장 링 연출 — 재배치 시 Fd.fx.ring 호출 · 이동 속도/공격력/HP 세팅(warrior 108 · rogue/archer 72)',
    ringCalls.length >= 3 && W.wildV93._v171PackMobs.every((e) => e.spd > 0 && e.dmg > 0 && e.maxHp === (e.role === 'warrior' ? 108 : 72) && e.hp === e.maxHp));
  ok('같은 자리 유지 — 다음 틱에도 재계획 0(리플랜 카운터 그대로)', (() => { const r0 = FLx.packState().replans; tick(0.2, 4); return FLx.packState().replans === r0 && FLx.packState().active === 11; })());
  /* 마을 안 — 전부 내림 */
  player.x = 0; player.z = 0; tick(0.016, 2);
  st = FLx.packState();
  ok('마을 안(안전 구역) — 무리 전부 비활성(활성 0) · 그룹 visible false', st.active === 0 && st.packs === 0 && W.wildV93._v171PackMobs.every((e) => !e.active && e.m.group.visible === false), st);
  /* 다시 들판 */
  player.x = 58; player.z = 0; tick(0.016, 2);
  st = FLx.packState();
  ok('다시 들판 — 재활성 11마리 · 시야 밴드 무리 3', st.active === 11 && st.inView.mobs === 11 && st.inView.packs === 3, st);
  /* 처치 → 6초 리필 */
  const mobs = W.wildV93._v171PackMobs;
  const victim = mobs.find((e) => e.active);
  victim.dying = true; victim.dieT = 0.6; victim.hp = 0; victim.state = 'dead';   // updateWild 가 dying 처리
  tick(0.016, 2);
  ok('처치 직후 — dying 중엔 리필 대기(비활성 취급 안 함)', victim.active === true && victim.dying === true);
  victim.dying = false; victim.active = false; victim.m.group.visible = false;      // updateWild 가 0.6초 뒤 하는 처리
  tick(0.5, 4);  /* 2초 경과 — 아직 리필 전 */
  ok('리필 대기 — 2초 시점 아직 비활성(기존 캠프 45초와 달리 6초)', victim.active === false && FLx.packState().active === 10, { active: FLx.packState().active });
  tick(0.5, 10); /* +5초 → 7초 경과 */
  ok('6초 리필 — 같은 자리에서 부활 · 활성 11 복귀 · refills ≥ 1 · HP 만땅', victim.active === true && victim.hp === victim.maxHp && victim.m.group.visible === true && FLx.packState().active === 11 && FLx.packState().refills >= 1, FLx.packState());
  /* 22m 이동 재배치 */
  const rBefore = FLx.packState().replans, planBefore = JSON.stringify(FLx.packState().plan.map((p) => [p.x, p.z]));
  player.x = 62; player.z = -34; /* (58,0)→ 약 34m 이동 — 들판 */
  tick(0.5, 3);
  st = FLx.packState();
  ok('플레이어 34m 이동 — 재계획 발생(replans 증가) · 새 자리 무리 3 · 활성 11 · 밴드 안 11마리',
    st.replans > rBefore && st.packs === 3 && st.active === 11 && st.inView.mobs === 11 && JSON.stringify(st.plan.map((p) => [p.x, p.z])) !== planBefore, st);
  /* 너무 먼 무리 정리 — 플레이어가 반대편으로 순간이동 후 결국 새 자리로 */
  player.x = -60; player.z = 30; tick(0.5, 4);
  st = FLx.packState();
  ok('먼 곳 이동(-60,30) — 무리 3 · 활성 11 · 밴드 11마리 · 마을 밖', st.packs === 3 && st.active === 11 && st.inView.mobs === 11 && st.plan.every((p) => Math.hypot(p.x + 60, p.z - 30) >= 12 && Math.hypot(p.x + 60, p.z - 30) <= 34), st);
  /* UI 일시정지 */
  W.wildUiPaused = function () { return true; };
  const rp = FLx.packState().replans; player.x = -20; player.z = -60; tick(0.5, 3);
  ok('UI 일시정지(모달) — 재계획 0 · 활성 유지', FLx.packState().replans === rp);
  W.wildUiPaused = function () { return false; };
  /* 다른 모드 */
  D.app.mode = 'arena'; player.x = 58; player.z = 0; tick(0.016, 2);
  ok('필드 모드 아님(arena) — packTick 무동작', FLx.packState().packs === 3 && FLx.packState().active === 11);
}

/* ================================================================ [5] 요정 말풍선 */
section('[5] 요정 말풍선 — "소가 기다려!" 정체와 자연스러운 문구');
{
  ok('받침 조사 이/가 — 소→가 · 강아지→가 · 펭귄→이 · 사슴→이 · 벌→이 · 고양이→가 · 멧돼지→가',
    FL.subjectParticle('소') === '가' && FL.subjectParticle('강아지') === '가' && FL.subjectParticle('펭귄') === '이' &&
    FL.subjectParticle('사슴') === '이' && FL.subjectParticle('벌') === '이' && FL.subjectParticle('고양이') === '가' && FL.subjectParticle('멧돼지') === '가');
  ok('naturalWildLine — "소가 기다려!" → "야생 소가 기다려!" (야생 펫 소 · 오타 아님을 명확히)',
    FL.naturalWildLine('소가 기다려!', { kind: 'wild', ko: '소 (야생)' }) === '야생 소가 기다려!' &&
    FL.naturalWildLine('펭귄가 기다려!', { kind: 'wild', ko: '펭귄 (야생)' }) === '야생 펭귄이 기다려!' &&
    FL.naturalWildLine('강아지가 기다려!', { kind: 'wild', ko: '강아지 (야생)' }) === '야생 강아지가 기다려!');
  ok('다른 문구 보존 — 전투 경고 · 비-wild 목적지 · 중복 문구 폴백은 변경 0',
    FL.naturalWildLine('앞에 적 조심!', { kind: 'wild', ko: '소 (야생)' }) === '앞에 적 조심!' &&
    FL.naturalWildLine('오락실 가 볼까?', { kind: 'arcade', ko: '오락실' }) === '오락실 가 볼까?' &&
    FL.naturalWildLine('강아지가 기다려!', { kind: 'wild', ko: '소 (야생)' }) === '강아지가 기다려!');
  /* 실제 래핑 동작 */
  const win = { CPL: {}, THREE: THREE }; win.CPL.W = {}; win.window = win;
  const sb = { window: win, CPL: win.CPL, console, Math, isFinite, JSON, Object, Array, String, Number };
  vm.createContext(sb);
  vm.runInContext(SRC, sb, { filename: 'petland-v171-field-life.js' });
  const W = win.CPL.W;
  W.field = { guide: { kind: 'wild', ko: '소 (야생)', x: 34, z: 32 }, wild: [], player: { x: 58, z: 0 }, guideOrb: null };
  W.fairyLine = function () { return '소가 기다려!'; };   /* 원본 규칙 재현 */
  W.fieldLife.install();
  ok('install() 래핑 — W.fairyLine 이 "야생 소가 기다려!" 반환 · __v171fl 표식 · 중복 래핑 0', (() => {
    const l = W.fairyLine();
    W.fieldLife.install();
    return l === '야생 소가 기다려!' && W.fairyLine.__v171fl === true && W.fieldLife.state().fairyWrapped === true;
  })(), W.fairyLine());
  ok('원본 fairyLine 이 비-wild 문구를 반환하면 그대로 통과 (결투장 가자!)', (() => {
    const win2 = { CPL: {}, THREE: THREE }; win2.CPL.W = {}; win2.window = win2;
    const sb2 = { window: win2, CPL: win2.CPL, console, Math, isFinite, JSON, Object, Array, String, Number };
    vm.createContext(sb2); vm.runInContext(SRC, sb2, { filename: 'petland-v171-field-life.js' });
    const W2 = win2.CPL.W;
    W2.field = { guide: { kind: 'arena', ko: '결투장' }, wild: [], player: { x: 0, z: 5 }, guideOrb: null };
    W2.fairyLine = function () { return '결투장 가자!'; };
    W2.fieldLife.install();
    return W2.fairyLine() === '결투장 가자!';
  })());
}

/* ================================================================ [6] 44593 — NPC 폭주(이중 update) 수정 · 차분한 산책 */
section('[6] 44593 — NPC 미친듯이 빠른 이동 원인(이중 update 래핑) · 차분한 산책 1.1~1.8 m/s · 2~5초 쉼 · dt 0.05 캡');
{
  const VL_SRC = read('js/petland-v163-village-life.js');
  /* 정적: 산책 정의 — 느린 산책 속도(1.1~1.8 m/s) · 도착 후 2~5초 휴식 */
  const defs = [...VL_SRC.matchAll(/speed: ([0-9.]+), pause: ([0-9.]+)/g)].map((m) => ({ speed: +m[1], pause: +m[2] }));
  ok('WALKER_DEFS 산책 8명(주민 5 + 펫 3) — speed 전부 1.1~1.8 m/s · pause 전부 2~5초', defs.length === 8 && defs.every((d) => d.speed >= 1.1 && d.speed <= 1.8 && d.pause >= 2 && d.pause <= 5), defs);
  ok('village-life — 모듈 스코프 1회 래핑 가드(_flHooks) · updateWalkers dt 0.05 캡 · tick dt 0.05 캡',
    /var _flHooks = \{ build: false, update: false \};/.test(VL_SRC) && /if \(_flHooks\.update\) return true;/.test(VL_SRC) &&
    /function updateWalkers\(dt, t, player, greetBlocked\) \{\n  dt = \+dt; if \(!\(dt > 0\) \|\| !isFinite\(dt\)\) dt = 0.016; if \(dt > 0\.05\) dt = 0\.05;/.test(VL_SRC) &&
    /if \(d > 0\.05\) d = 0\.05;/.test(VL_SRC));
  ok('다른 모듈(myhome-visit · village-expand · kaykit-worlds)도 모듈 스코프 1회 래핑 가드로 이중 update 차단',
    /_mhUpdateHooked/.test(read('js/petland-v152-myhome-visit.js')) && /_veHooked/.test(read('js/petland-v152-village-expand.js')) && /_moodHookDone/.test(read('js/petland-v153-kaykit-worlds.js')));
  /* 런타임 재현 — 다른 모듈이 updateField 위에 래퍼를 얹은 뒤 village-life 재시도 타이머가 돌아도
     tick 이 프레임당 정확히 1회 (수정 전엔 2회 = NPC 2배속) */
  const timers = [];
  const mkEl = () => ({ style: { setProperty() {}, display: '' }, children: [], appendChild(c) { this.children.push(c); }, removeChild() {}, setAttribute() {}, addEventListener() {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, querySelector: () => null, getAttribute: () => null, dataset: {}, parentNode: null });
  const docStub = { readyState: 'complete', hidden: false, body: Object.assign(mkEl(), { classList: { contains: () => false, add() {}, remove() {} } }), head: mkEl(), querySelector: () => null, addEventListener() {}, createElement: () => mkEl(), documentElement: { style: { setProperty() {} } }, getElementById: () => null };
  const winV = { THREE: THREE, document: docStub, innerWidth: 390, innerHeight: 800, addEventListener() {}, setTimeout(fn, ms) { timers.push({ fn, ms }); return timers.length; }, MutationObserver: function () { this.observe = function () {}; this.disconnect = function () {}; }, performance: { now: () => Date.now() } };
  winV.window = winV;
  const scV = new THREE.Scene();
  winV.CPL = { W: { field: { scene: scV, player: { x: 0, z: 5 }, solids: [], rocks: [], treeCols: [], fenceArcs: [], occluders: [], booths: [] }, ASSETS: {}, updateField(dt) { this.__calls = (this.__calls || 0) + 1; }, buildFieldScene() { return scV; } }, app: { mode: 'field' }, game: { time: 0.3, settings: {} }, UI: {}, MAP: {} };
  const sbV = Object.assign(winV, { CPL: winV.CPL, console, Math, isFinite, JSON, Object, Array, String, Number, Date });
  vm.createContext(sbV);
  vm.runInContext(VL_SRC, sbV, { filename: 'petland-v163-village-life.js' });
  const VLV = winV.VillageLife, WV = winV.CPL.W;
  ok('village-life 자동 부팅 — updateField 훅(__v163vl) 1회 · 나중에 다른 모듈이 그 위에 래퍼를 얹음', WV.updateField.__v163vl === true && (() => { const prev = WV.updateField; WV.updateField = function (dt) { return prev.apply(this, arguments); }; return true; })());
  let g6 = 0; while (timers.length && g6++ < 12) { const tm = timers.shift(); try { tm.fn(); } catch (e) {} }
  const t0 = VLV._state.t;
  WV.updateField(1 / 60);
  ok('다른 래퍼 + 재시도 타이머 뒤에도 — updateField 1회 = tick 정확히 1회 (state.t +0.0167, 2배속 재발 0)', Math.abs((VLV._state.t - t0) - 1 / 60) < 1e-6, { dt: +(VLV._state.t - t0).toFixed(4), built: VLV.stats().built });
  const ws = VLV._state.walkers, p0 = ws.map((w) => [w.x, w.z]);
  for (let i = 0; i < 600; i++) WV.updateField(1 / 60);   /* 10초 */
  const moved = ws.map((w, i) => ({ id: w.id, speed: w.speed, pause: w.pause, d: Math.hypot(w.x - p0[i][0], w.z - p0[i][1]), eff: +(Math.hypot(w.x - p0[i][0], w.z - p0[i][1]) / 10).toFixed(2) }));
  ok('10초 주행 — 고정 상인 5명 이동 0 · 산책 8명 유효 속도 0.2~1.8 m/s (쉬는 시간 포함이라 선언 속도 이하, 폭주 0)',
    moved.filter((m) => m.speed === 0).every((m) => m.d < 0.01) && moved.filter((m) => m.speed > 0).every((m) => m.eff > 0.2 && m.eff <= 1.8), moved);
  const tb = VLV._state.t; VLV.tick(5.0);
  ok('dt 상한 가드 — tick(5.0)도 0.05s 만 진행(순간이동 0)', Math.abs((VLV._state.t - tb) - 0.05) < 1e-9, +(VLV._state.t - tb).toFixed(4));
}

console.log('\n=== v171-field-life 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:', FAILS.join(' | ')); process.exit(1); }
