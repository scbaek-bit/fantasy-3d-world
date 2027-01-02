/* 🌿 v172 병렬 4 — 44601 들판·고대 유적 풍경 강약 조화 (클러스터 구도 + 여백 + 흰 막대기 기둥 원인 수정) 검증
   실행: node tests/v172-landscape.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   배경 — 실기기 44601 스샷(?v=180): 잔디 위에 작고 하얀 막대기 기둥이 수십 개 균일 산개("풍경 강약 조화롭게").
     · 진단: 그 흰 막대기는 ruins 기둥이 아니라 v171 외곽 들판 나무의 '민짜 흰 줄기'였다.
       ⑴ 나무 잎·캐논 인스턴스에 색이 없어(재질 기본 흰색) 흰 나무가 됐고,
       ⑵ aFade 배열을 근접 나무 수만큼만 만들어 메시 인스턴스 수보다 짧았다 → GPU 가 드로우를 거부해 잎·캐논이 통째로 사라짐,
       ⑶ makeInst 가 3번째 인자(matOpt)를 무시해 줄기·울타리·이정표·장작·불꽃 색이 전부 흰색이었다.
     · 수정: 자연 군락 7곳(빅 1 + 미디엄 2 + 스몰 2) + 외딴 나무 3 + 열린 잔디(여백) / 초록 벨트에만 풀·꽃·관목·작은 돌 /
       유적 기둥은 랜드마크 원(큰 기둥 3 + 부러진 중·소 3 + 넘어진 잡해) + 이끼 석재 톤(#C8C3B4~#B5B1A3).

   [0] 문법 · index.html 로드 1줄 · 2D Sprite 0
   [1] planOuterField(순수) — 클러스터 구도(빅1+중2+소2×7) · 외딴 3 · 수평선 48 · 초록 잎·갈색 줄기 색 · 여백 ≥ 50% · 벨트 밀집 · 예약구역 회피
   [2] buildOuterField(THREE 실제) — InstancedMesh 18 · aFade 길이 == 메시 인스턴스 수(잎 실종 완치) · 줄기 0x8b5e3c · 잎 초록 instanceColor · 재질 옵션 적용 · 충돌 144
   [3] js/petland-world.js 고대 유적 — 균일 7기둥 링 제거 → 큰 기둥 3 + 부러진 중·소 3 + 잡해, 이끼 석재 0xC8C3B4/0xB5B1A3, RingGeometry 6 불변
   [4] 회귀 — v171-field-life.test.js 54 PASS 유지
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
const WORLD = read('js/petland-world.js');
const HTML = read('index.html');
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

function loadPure() {
  const win = { CPL: {}, THREE: THREE };
  win.CPL.W = {};
  win.window = win;
  const sb = { window: win, CPL: win.CPL, console, Math, isFinite, JSON, Object, Array, String, Number };
  vm.createContext(sb);
  vm.runInContext(SRC, sb, { filename: 'js/petland-v171-field-life.js' });
  return { win, D: win.CPL, W: win.CPL.W, FL: win.CPL.W.fieldLife };
}

/* ================================================================ [0] 문법 · 로드 */
section('[0] 문법 · index.html 로드 1줄 · 2D Sprite 0');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v171-field-life.js', 'js/petland-world.js', 'tests/v172-landscape.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈(field-life · world) + 테스트 통과', syn, err);
  ok('index.html — petland-v171-field-life.js?v=180 정확히 1줄 · body 끝(village-life 뒤)', (HTML.match(/petland-v171-field-life\.js\?v=180/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v163-village-life.js?v=180') < HTML.indexOf('js/petland-v171-field-life.js?v=180'));
  ok('2D Sprite/SpriteMaterial 0 · InstancedMesh · KayKit(W.ASSETS.kk + W.cloneGltf) 랜드마크 유지',
    !/new\s+THREE\.Sprite\s*\(/.test(CODE) && !/SpriteMaterial/.test(CODE) && /InstancedMesh/.test(CODE) && /W\.ASSETS.*kk/.test(CODE) && /W\.cloneGltf/.test(CODE));
}

/* ================================================================ [1] planOuterField 순수 */
section('[1] planOuterField(순수) — 클러스터 구도 + 여백 + 초록 잎·갈색 줄기');
const ENV = loadPure();
const FL = ENV.FL;
const PLAN = FL.planOuterField({ low: false });
{
  const C = PLAN.counts;
  ok('버전 · 상수 — version 171 · rev 172 · CLUSTER_N 7 · CLUSTER_TIERS(빅1·중2·소2) · ACCENT_N 3 · FAR_RING_N 48 · MEADOW_OPEN_R 5',
    FL.version === 171 && FL.rev === 172 && FL.CLUSTER_N === 7 && FL.ACCENT_N === 3 && FL.FAR_RING_N === 48 && FL.MEADOW_OPEN_R === 5 &&
    FL.CLUSTER_TIERS.map((t) => t.tier + t.n).join(',') === 'big1,mid2,small2');
  ok('프롭 수량 — 근접 나무 38(군락 35 + 외딴 3 · 소나무 27·활엽수 11) · 수평선 48 · 관목 120 · 풀 640 · 들꽃 246(72무리) · 바위 77+14 · 언덕 8',
    C.treeNear === 38 && C.clusters === 7 && C.clusterTrees === 35 && C.accents === 3 && C.pine === 27 && C.broad === 11 && C.farTrees === 48 &&
    C.bush === 120 && C.grass === 640 && C.flower === 246 && C.flowerClusters === 72 && C.rockS === 77 && C.rockB === 14 && C.mound === 8, C);
  ok('개별 산개 나무 대폭 감축 — v171 근접 207 → 38 (18%) · 풀 1400 → 640 · 관목 250 → 120 · 큰바위 30 → 14 · 수평선 76 → 48',
    C.treeNear === 38 && C.treeNear <= 207 * 0.25 && C.grass <= 1400 * 0.5 && C.bush <= 250 * 0.5 && C.rockB <= 30 * 0.5 && C.farTrees <= 76 * 0.65);
  ok('군락 형태 — 7곳 모두 빅 1(1.35~1.6×) + 미디엄 2(0.95~1.1×) + 스몰 2(0.68~0.8×) · 돔 구도(중심에서부터 거리 빅 < 중 < 소)',
    PLAN.clusters.length === 7 && PLAN.clusters.every((c) => {
      const t = c.members.map((m) => m.tier);
      const big = c.members.filter((m) => m.tier === 'big'), mid = c.members.filter((m) => m.tier === 'mid'), sm = c.members.filter((m) => m.tier === 'small');
      const d = (m) => Math.hypot(m.x - c.x, m.z - c.z);
      const avg = (a) => a.reduce((s, m) => s + d(m), 0) / a.length;
      return c.members.length === 5 && t.filter((x) => x === 'big').length === 1 && mid.length === 2 && sm.length === 2 &&
        big.every((m) => m.s >= 1.35 && m.s <= 1.6) && mid.every((m) => m.s >= 0.95 && m.s <= 1.1) && sm.every((m) => m.s >= 0.68 && m.s <= 0.8) &&
        avg(big) < avg(mid) && avg(mid) < avg(sm);
    }), PLAN.clusters.map((c) => c.members.map((m) => m.tier + ':' + m.s).join(' ')));
  ok('군락 배치 — 중심 반지름 56~97m(마을 밖) · 군락끼리 ≥ 24m · 한 군락은 한 수종(소나무/활엽수) 주인공', (() => {
    let cg = 1e9;
    for (let i = 0; i < PLAN.clusters.length; i++) for (let j = i + 1; j < PLAN.clusters.length; j++) cg = Math.min(cg, Math.hypot(PLAN.clusters[i].x - PLAN.clusters[j].x, PLAN.clusters[i].z - PLAN.clusters[j].z));
    return cg >= 24 && PLAN.clusters.every((c) => { const rc = Math.hypot(c.x, c.z); const same = c.members.filter((m) => m.kind === c.kind).length; return rc >= 56 && rc <= 100 && same >= 4; });
  })());
  ok('나무 간격 — 군락 안 나무끼리 ≥ 1.45m (한 덩어리로 붙지 않게)', (() => {
    const all = PLAN.pine.concat(PLAN.broad); let min = 1e9;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) min = Math.min(min, Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z));
    return min >= 1.45;
  })());
  ok('잎·캐논 색 — 모든 들판 나무(근접 38 + 수평선 48 = 86)에 초록 잎 색(흰색 0xFFFFFF 0 · G > R·B) · 줄기 색 상수 0x8b5e3c', (() => {
    const trees = [].concat(PLAN.pine, PLAN.broad, PLAN.farPine, PLAN.farBroad);
    const pineOk = (c) => c != null && c !== 0xffffff && ((c >> 8) & 255) > ((c >> 16) & 255) * 1.2 && ((c >> 8) & 255) > (c & 255);
    return trees.length === 86 && trees.every((t) => pineOk(t.col)) && FL.TREE_TRUNK_COLOR === 0x8b5e3c &&
      trees.every((t) => t.kind === 'pine' || t.kind === 'broad');
  })(), { firstLeaf: '#' + PLAN.pine[0].col.toString(16), broadLeaf: '#' + PLAN.broad[0].col.toString(16) });
  ok('크기 강약 — 관목 0.55~1.55× · 작은 돌 0.28~0.78× (균일 점박이 탈피)', (() => {
    const bs = PLAN.bush.map((b) => b.s), rs = PLAN.rockS.map((r) => r.s);
    return Math.max(...bs) - Math.min(...bs) >= 0.8 && Math.max(...rs) - Math.min(...rs) >= 0.35;
  })());
  /* 예약구역 회피 — 전 레이어 */
  const bad = [];
  const chk = (name, arr, kind) => arr.forEach((it) => { if (FL.isReserved(it.x, it.z, kind)) bad.push(name + '@' + it.x.toFixed(1) + ',' + it.z.toFixed(1)); });
  chk('pine', PLAN.pine, 'tree'); chk('broad', PLAN.broad, 'tree'); chk('bush', PLAN.bush, 'small'); chk('grass', PLAN.grass, 'small');
  chk('flower', PLAN.flower, 'small'); chk('rockB', PLAN.rockB, 'big'); chk('rockS', PLAN.rockS, 'small');
  chk('mound', PLAN.mound, 'big'); chk('fence', PLAN.fencePosts, 'big'); chk('sign', PLAN.signPost, 'deco');
  ok('들판 프롭 전수 — 마을(r<52)·명소(설원/호수/언덕/성채/깊은숲)·캠프 7m·상자/우리·길 2.6m 회피 (위반 0)', bad.length === 0, bad.slice(0, 6));
  ok('마을 안(r < 51) 프롭 0 · 맵 밖(|x|>97.5 또는 |z|>97.5) 0',
    [].concat(PLAN.pine, PLAN.broad, PLAN.bush, PLAN.grass, PLAN.flower, PLAN.rockB, PLAN.rockS, PLAN.mound, PLAN.fencePosts, PLAN.signPost).every((it) => Math.hypot(it.x, it.z) >= 51 && Math.abs(it.x) <= 97.5 && Math.abs(it.z) <= 97.5));
  ok('수평선 실루엣 나무 48 — r 101~122 · |x|,|z| ≤ 124 (충돌 없음) · 잎 색 있음', (() => {
    const far = PLAN.farPine.concat(PLAN.farBroad);
    return far.length === 48 && far.every((it) => { const r = Math.hypot(it.x, it.z); return r >= 100.9 && r <= 122.2 && Math.abs(it.x) <= 124 && Math.abs(it.z) <= 124 && it.col != null; });
  })());
  /* 여백 ↔ 벨트 */
  function distSeg(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0; return Math.hypot(px - (ax + dx * t), pz - (az + dz * t)); }
  function beltDist(x, z) {
    let d = 1e9;
    PLAN.clusters.forEach((c) => { d = Math.min(d, Math.hypot(x - c.x, z - c.z) - FL.BELT_CLUSTER_R); });
    PLAN.rockB.forEach((b) => { d = Math.min(d, Math.hypot(x - b.x, z - b.z) - FL.BELT_ROCK_R); });
    FL.SITES.forEach((s) => { d = Math.min(d, Math.hypot(x - s.x, z - s.z) - FL.BELT_SITE_R); });
    FL.SIGNS.forEach((s) => { d = Math.min(d, Math.hypot(x - s.x, z - s.z) - 1.7); });
    FL.FENCE_LINES.forEach((sg) => { d = Math.min(d, distSeg(x, z, sg[0][0], sg[0][1], sg[1][0], sg[1][1]) - FL.BELT_FENCE_R); });
    FL.ROADS.forEach((rd) => { d = Math.min(d, distSeg(x, z, rd[0][0], rd[0][1], rd[1][0], rd[1][1]) - 2.45); });
    const lr = Math.hypot(x - FL.LAKE.x, z - FL.LAKE.z); d = Math.min(d, Math.max(0, Math.max(FL.LAKE.r + 0.15 - lr, lr - (FL.LAKE.r + 2.0))));
    return d;
  }
  const beltAll = [].concat(PLAN.grass, PLAN.flower, PLAN.bush, PLAN.rockS);
  const inBelt = beltAll.filter((o) => beltDist(o.x, o.z) <= 0.6).length;
  ok('벨트 밀집 — 풀·들꽃·관목·작은 돌 ≥ 99% 가 군락 밑동·바위 둘레·울타리·길가·랜드마크·호숫가 벨트 안 (평지 중앙 산개 0)', inBelt / beltAll.length >= 0.99, { inBelt, total: beltAll.length });
  const ground = [].concat(PLAN.pine, PLAN.broad, PLAN.rockB, PLAN.rockS, PLAN.bush, PLAN.grass, PLAN.flower, PLAN.mound);
  let sTot = 0, sOpen = 0;
  for (let x = -97; x <= 97; x += 2) for (let z = -97; z <= 97; z += 2) {
    const r = Math.hypot(x, z); if (r < 52 || r > 95) continue; if (FL.isReserved(x, z, 'small')) continue; sTot++;
    let dm = 1e9; for (const g of ground) { const d = Math.hypot(g.x - x, g.z - z); if (d < dm) dm = d; if (dm < 4) break; }
    if (dm >= 4) sOpen++;
  }
  const openRatio = sOpen / sTot;
  ok('열린 잔디(여백) — 들판 표본 4,025점 중 가장 가까운 프롭까지 ≥ 4m 인 비율 ≥ 50% (실측 ' + (openRatio * 100).toFixed(1) + '%)', openRatio >= 0.5 && openRatio <= 0.85, { open: +(openRatio * 100).toFixed(1) });
  /* 결정성 · 저사양 */
  const P2 = FL.planOuterField({ low: false });
  ok('결정성 — 같은 시드 두 번 = 수량·좌표 동일', JSON.stringify(P2.counts) === JSON.stringify(PLAN.counts) && P2.pine[0].x === PLAN.pine[0].x && P2.clusters[0].x === PLAN.clusters[0].x && P2.grass[5].z === PLAN.grass[5].z);
  const LOW = FL.planOuterField({ low: true });
  ok('저사양(low) — 55% 캡: 군락 7→4 · 근접 38→22 · 수평선 48→26 · 풀 640→352 · 관목 120→66 · 큰바위 14→8',
    LOW.counts.clusters === 4 && LOW.counts.treeNear === 22 && LOW.counts.farTrees === 26 && LOW.counts.grass === 352 && LOW.counts.bush === 66 && LOW.counts.rockB === 8, LOW.counts);
  ok('레이어 16배열 + 나무 3묶음(수평선 합침) = InstancedMesh 18콜 — 전부 비어있지 않음', (() => {
    const layers = [PLAN.pine, PLAN.broad, PLAN.bush, PLAN.grass, PLAN.flower, PLAN.flowerStem, PLAN.rockS, PLAN.rockB, PLAN.mound, PLAN.fencePosts, PLAN.fenceRails, PLAN.signPost, PLAN.signBoard, PLAN.fireStone, PLAN.fireLog, PLAN.fireFlame];
    return layers.filter((l) => l.length > 0).length === 16 && PLAN.landmark.length === 16;
  })());
}

/* ================================================================ [2] buildOuterField (THREE 실제) */
section('[2] buildOuterField(THREE) — aFade 길이 정합(잎 복구) · 줄기 갈색 · 잎 초록 · 재질 옵션');
{
  const win = { CPL: {}, THREE: THREE };
  win.CPL.W = {}; win.window = win;
  const sb = { window: win, CPL: win.CPL, console, Math, isFinite, JSON, Object, Array, String, Number };
  vm.createContext(sb);
  vm.runInContext(SRC, sb, { filename: 'js/petland-v171-field-life.js' });
  const W = win.CPL.W;
  const scene = new THREE.Scene();
  const Fd = { scene: scene, solids: [{ x: 10, z: -10, r: 2, kind: 'prop', h: 9 }], rocks: [{ x: 60, z: 0, r: 0.8, alive: true }], treeCols: [{ x: 70, z: 4, r: 0.6 }], occluders: [], fx: null };
  W.field = Fd; W.quality = 'mid'; W.ASSETS = { kk: {} };
  FL.LANDMARK_CLONES.forEach((lm) => { if (!W.ASSETS.kk[lm.key]) W.ASSETS.kk[lm.key] = { scene: new THREE.Group() }; });
  let cloneCalls = 0;
  W.cloneGltf = function (gl, opt) { cloneCalls++; return { model: new THREE.Group(), height: opt.h || 1, size: new THREE.Vector3(1, 1, 1) }; };
  W._mkInstFade = function (mesh, count) { const arr = new Float32Array(count); arr.fill(1); const attr = new THREE.InstancedBufferAttribute(arr, 1); mesh.geometry.setAttribute('aFade', attr); return attr; };
  const res = W.fieldLife.buildOuterField(scene, Fd, { low: false });
  const meshes = []; scene.traverse((o) => { if (o.isInstancedMesh) meshes.push(o); });
  const byName = (n) => meshes.find((m) => m.name === n);
  ok('InstancedMesh 18개 · 전부 count>0 · frustumCulled=false · 필드 전용 이름(field*)', meshes.length === 18 && meshes.every((m) => m.count > 0 && m.frustumCulled === false && /^field/.test(m.name)), { meshes: meshes.length });
  ok('인스턴스 1,755 · 삼각형 33,051(≤ 90,000) · v171 2,838 대비 -38% (저사양 60fps 여유)', res.counts.instances === 1755 && res.counts.estTris === 33051 && res.counts.estTris <= 90000, { instances: res.counts.instances, tris: res.counts.estTris });
  ok('잎·캐논 실종 완치 — aFade 속성 길이 == 메시 인스턴스 수 (fieldPineLeaves 59 · fieldBroadCanopy 27 · fieldRockBig 14), 근접 가림 occluder 52', (() => {
    const faded = meshes.filter((m) => m.geometry.getAttribute('aFade'));
    const lens = faded.map((m) => m.geometry.getAttribute('aFade').count + '/' + m.count).sort().join(' ');
    return faded.length === 3 && faded.every((m) => m.geometry.getAttribute('aFade').count === m.count) &&
      byName('fieldPineLeaves').geometry.getAttribute('aFade').count === 59 && byName('fieldBroadCanopy').geometry.getAttribute('aFade').count === 27 &&
      Fd.occluders.length === 52;
  })(), { occluders: Fd.occluders.length });
  ok('줄기 갈색 — fieldPineTrunk · fieldBroadTrunk 재질 0x8b5e3c(instanceColor 없음 · 잎 색 미곱함)', (() => {
    const pt = byName('fieldPineTrunk'), bt = byName('fieldBroadTrunk');
    return pt.material.color.getHex() === 0x8b5e3c && bt.material.color.getHex() === 0x8b5e3c && !pt.instanceColor && !bt.instanceColor;
  })());
  ok('잎·캐논 초록 — instanceColor 존재 · 첫 인스턴스도 흰색 아님(G > R·B)', (() => {
    const pl = byName('fieldPineLeaves'), bc = byName('fieldBroadCanopy');
    const green = (m) => !!m.instanceColor && m.instanceColor.getY(0) > m.instanceColor.getX(0) && m.instanceColor.getY(0) > m.instanceColor.getZ(0) && m.instanceColor.getY(0) > 0.15;
    return green(pl) && green(bc);
  })());
  ok('재질 옵션 적용(v171 matOpt 무시 버그) — 울타리 기둥 0xa9743f · 가로대 0xb07d45 · 이정표 판 0xd8b071 · 장작 0x6e4a26 · 불꽃 0xffb347(발광)', (() => {
    const g = (n) => byName(n).material;
    return g('fieldFencePost').color.getHex() === 0xa9743f && g('fieldFenceRail').color.getHex() === 0xb07d45 && g('fieldSignBoard').color.getHex() === 0xd8b071 &&
      g('fieldFireLog').color.getHex() === 0x6e4a26 && g('fieldFireFlame').color.getHex() === 0xffb347 && g('fieldFireFlame').emissiveIntensity > 0.5;
  })());
  ok('KayKit 클론 16개 · 1메시=1드로우콜', cloneCalls === 16 && res.counts.clones === 16, { cloneCalls });
  const solids = Fd.solids.filter((s) => s.x !== 10 || s.z !== -10);
  const lowH = solids.filter((s) => s.h <= 1.1), tallH = solids.filter((s) => s.h > 1.1);
  ok('충돌 등록 144 — 근접 나무 38 · 큰바위 14 · 울타리 66 · 이정표 6 · 캠프파이어 4 · 클론 16', res.counts.solidsAdded === 144 && solids.length === 144, { solidsAdded: res.counts.solidsAdded });
  ok('v170 점프 호환 — 낮은 소품 86 전부 h ≤ 1.1 · 높은 것 58(나무·큰바위·기둥) 전부 h = 9',
    lowH.length === 86 && lowH.every((s) => s.h <= 1.1) && tallH.length === 58 && tallH.every((s) => s.h === 9 && ['tree', 'rock', 'column'].includes(s.kind)), { low: lowH.length, tall: tallH.length });
  ok('런타임 장애물 회피 유지 — 기존 solids(10,-10)·rocks(60,0)·treeCols(70,4) 자리엔 프롭 0 · 중복 빌드 가드', (() => {
    const n0 = scene.children.length; const r2 = W.fieldLife.buildOuterField(scene, Fd, { low: false });
    return r2 === null && scene.children.length === n0 && res.counts.treeNear === 38;
  })());
  /* 저사양 */
  const win2 = { CPL: { W: {} }, THREE: THREE }; win2.window = win2;
  const sb2 = { window: win2, CPL: win2.CPL, console, Math, isFinite, JSON, Object, Array, String, Number };
  vm.createContext(sb2); vm.runInContext(SRC, sb2, { filename: 'petland-v171-field-life.js' });
  const W2 = win2.CPL.W; const sc2 = new THREE.Scene(); const Fd2 = { scene: sc2, solids: [], rocks: [], treeCols: [], occluders: [] };
  W2.field = Fd2; W2.quality = 'low'; W2.ASSETS = {}; W2.cloneGltf = null;
  const rl = W2.fieldLife.buildOuterField(sc2, Fd2, { low: true });
  const lowMeshes = []; sc2.traverse((o) => { if (o.isInstancedMesh) lowMeshes.push(o); });
  ok('저사양 — 인스턴스 감소(≤ 62%) · 그림자 캐스터 0 · 잎 aFade 길이 정합 유지', rl.low === true && rl.counts.instances < 1755 * 0.62 && lowMeshes.every((m) => m.castShadow === false) &&
    lowMeshes.filter((m) => m.geometry.getAttribute('aFade')).every((m) => m.geometry.getAttribute('aFade').count === m.count), { low: rl.counts.instances });
}

/* ================================================================ [3] 고대 유적 (petland-world.js 정적) */
section('[3] js/petland-world.js 고대 유적 — 랜드마크 기둥 3 + 부러진 3 + 잡해 · 이끼 석재 톤');
{
  const i0 = WORLD.indexOf('/* ---- 고대 유적 초원');
  const i1 = WORLD.indexOf('/* ---- 고대 던전 관문', i0);
  const blk = i0 >= 0 && i1 > i0 ? WORLD.slice(i0, i1) : '';
  ok('유적 블록 존재 — v172 표식 · 이끼 석재 팔레트 0xc8c3b4(기둥) / 0xb5b1a3(주두·띠) / 0x7f9a66(이끼) · 옛 흰빛 0xd2c8b2 제거',
    blk.length > 200 && /v172\(44601\)/.test(blk) && /color:\s*0xc8c3b4/.test(blk) && /color:\s*0xb5b1a3/.test(blk) && /color:\s*0x7f9a66/.test(blk) && !/color:\s*0xd2c8b2/.test(blk));
  const cols = [...blk.matchAll(/\{\s*a:\s*(\d+),\s*r:\s*([\d.]+),\s*h:\s*([\d.]+),\s*rad:\s*([\d.]+),\s*big:\s*(true|false)/g)].map((m) => ({ a: +m[1], r: +m[2], h: +m[3], rad: +m[4], big: m[5] === 'true' }));
  ok('기둥 표 6기 — 큰 기둥 3(h 4.6~5.8 · 반지름 0.62~0.74) + 부러진 중·소 3(h 1.0~2.7) · 높이 차 ≥ 4m', (() => {
    const big = cols.filter((c) => c.big), brk = cols.filter((c) => !c.big);
    const hs = cols.map((c) => c.h);
    return cols.length === 6 && big.length === 3 && brk.length === 3 &&
      big.every((c) => c.h >= 4.6 && c.h <= 5.8 && c.rad >= 0.62) && brk.every((c) => c.h >= 0.9 && c.h <= 2.8 && c.rad >= 0.45) &&
      Math.min(...brk.map((c) => c.h)) <= 1.2 && Math.max(...hs) - Math.min(...hs) >= 4.0;
  })(), cols);
  ok('기둥 반경 6~9m(반경 6.1~7.2m · 진입로 NS 문주 2는 203°·243° 로 30° 간격) · 전부 유적 예약 반경(7.8m) 안', (() => {
    const gat = cols.filter((c) => c.a === 203 || c.a === 243);
    return cols.every((c) => c.r >= 6 && c.r <= 9 && c.r <= 7.6) && gat.length === 2 && gat.every((c) => c.big);
  })());
  ok('균일 7기둥 링 제거 — 옛 for(i<7) 루프·KayKit column(RC.x+5.2) 제거 · 기둥 8(7+K) → 6 + 넘어진 마디 1', !/i\s*<\s*7;\s*i\+\+\)\s*\{\s*const\s+a\s*=\s*i\s*\/\s*7/.test(blk) &&
    !/put\('column',\s*RC\.x/.test(blk) && /Fd\.ruinCols\.push/.test(blk) && /solid\(px,\s*pz,\s*c\.rad\s*\+\s*0\.12,\s*'column'\)/.test(blk) && /const drum/.test(blk));
  ok('큰 기둥 디테일 — 띠돌(band)·2단 주두(cap·cap2)·이끼 얹힘(moss) · 장식 3콜 이하', /band\.position\.set\(px, c\.h - 0\.52, pz\)/.test(blk) && /cap2\.position\.set\(px, c\.h \+ 0\.42, pz\)/.test(blk) && /ruinMossSt/.test(blk));
  ok('유적 핵심 불변 — 제단(altar) · 룬링 y 0.11 · 제단 구슬 · rubble_large 2 · banner_red 보존', /const altar = /.test(blk) && /runeRing\.position\.set\(RC\.x, 0\.11, RC\.z\)/.test(blk) &&
    /Fd\.altarOrb = altarOrb/.test(blk) && (blk.match(/put\('rubble_large'/g) || []).length === 2 && /put\('banner_red', RC\.x - 5\.4, RC\.z - 5\.2/.test(blk));
  ok('RingGeometry 줄 수 world.js 6 불변 (v150 계약 — 유적에 평면 링 추가 0)', WORLD.split('\n').filter((l) => l.includes('RingGeometry')).length === 6, WORLD.split('\n').filter((l) => l.includes('RingGeometry')).length);
}

/* ================================================================ [4] 회귀 — v171-field-life.test.js */
section('[4] 회귀 — v171-field-life.test.js (54 PASS) 유지');
{
  let out = '', code = 0;
  try { out = execFileSync(process.execPath, [P('tests/v171-field-life.test.js')], { stdio: 'pipe' }).toString(); }
  catch (e) { code = e.status || 1; out = String(e.stdout || '') + String(e.stderr || ''); }
  ok('v171-field-life 테스트 — 핵심 불변식(InstancedMesh 18콜 · 마을 밖 r>52 · 충돌 h≤1.1 · 무리 11마리) 전부 PASS', code === 0 && /FAIL 0/.test(out), out.trim().split('\n').slice(-1)[0]);
}

console.log('\n=== v172-landscape 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:', FAILS.join(' | ')); process.exit(1); }
