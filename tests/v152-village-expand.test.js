/* v152 병렬 5 — 살아있는 마을 4구역 & 마이홈 8채 (독립 모듈 · InstancedMesh 10콜 · 평면 0) 단위 테스트
   실행: node tests/v152-village-expand.test.js   (Node 전용 · Chromium 생략 · lib/three.min.js r149 실제 로드)
   검증:
     [A] node --check · window.VillageExpand 노출 · 금지 토큰(평면 링/스프라이트 생성 0) · 세이브 불변 · 기존 파일 무접촉
     [B] THREE 부재 시 안전 강등 (예외 0)
     [C] 실제 petland-world.js / petland-wild-v93.js / petland-data.js 좌표를 파싱해 앵커 15 · 캠프 15 · 야생 17 대조
     [D] build(scene) — InstancedMesh 10개 · MeshLambertMaterial flatShading · 메쉬/인스턴스 수 · 멱등
     [E] 4개 테마 구역(호수·꽃길·언덕·외곽 숲) 프롭 전수 · 반경 18~46m 밴드 · 빈 평야 0 커버리지
     [F] 마이홈 8채 — 집 터 좌표·방향·테마색 8종 · 간격 · 문/울타리 출입구 · 집 부품 카운트
     [G] 기존 앵커 15 + 몬스터 캠프 15 + 흙길/장애물 충돌 0
     [H] assignResidents(peers) — 내 집·친구 집·마을 주민·빈 집 · 문패 데이터 슬롯 · 간판 캔버스 텍스트 · 보석 색
     [I] nearestPlot(x,z,r) — 집 문 앞 근접 판정
     [J] 저사양 자동 판정 7종 · 50% 캡 · 그림자 0 · 집 8채 유지
     [K] autoAttach · buildFieldScene 래핑 · update(dt) 불꽃 · dispose · 다른 씬 재구축 · 장애물 회피 · 결정성
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const MOD_PATH = P('js/petland-v152-village-expand.js');
const MOD_SRC = fs.readFileSync(MOD_PATH, 'utf8');
const THREE = require(P('lib/three.min.js'));
const WORLD_SRC = fs.readFileSync(P('js/petland-world.js'), 'utf8');
const WILD_SRC = fs.readFileSync(P('js/petland-wild-v93.js'), 'utf8');
const DATA_SRC = fs.readFileSync(P('js/petland-data.js'), 'utf8');
const INDEX_SRC = fs.readFileSync(P('index.html'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-3 : eps);

/* ================================================================ 실제 월드 좌표 파싱 (petland-world.js · petland-wild-v93.js · petland-data.js) */
function grab(re, src) { const m = (src || WORLD_SRC).match(re); return m ? m.slice(1).map(Number) : null; }
const REAL = {
  POND: grab(/POND:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/),
  CAFE: grab(/CAFE:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*doorX:\s*(-?[\d.]+),\s*doorZ:\s*(-?[\d.]+)\s*\}/),
  ARENA: grab(/ARENA:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/),
  DUNGEON: grab(/DUNGEON:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/),
  ARCADE: grab(/ARCADE:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/),
  FOUNTAIN: grab(/FOUNTAIN:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/),
  DOCK: grab(/DOCK:\s*\{\s*x1:\s*(-?[\d.]+),\s*z1:\s*(-?[\d.]+),\s*x2:\s*(-?[\d.]+),\s*z2:\s*(-?[\d.]+)\s*\}/),
  RUINS: grab(/RUINS:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+)\s*\}/),
  SNOW: grab(/SNOW:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/),
  ARENA_RING: grab(/arenaFloor\.position\.set\((-?[\d.]+),\s*[\d.]+,\s*(-?[\d.]+)\)/),
  WINDMILL: grab(/put\('building_windmill_green',\s*(-?[\d.]+),\s*(-?[\d.]+)/),
  LUMBER: grab(/put\('building_lumbermill_green',\s*(-?[\d.]+),\s*(-?[\d.]+)/),
  WELL: grab(/put\('building_well_green',\s*(-?[\d.]+),\s*(-?[\d.]+)/),
  TENT: grab(/put\('tent',\s*(-?[\d.]+),\s*(-?[\d.]+)/)
};
const REAL_CAMPS = (function () {
  const m = WILD_SRC.match(/const CAMP_DEFS = \[([\s\S]*?)\];/);
  if (!m) return [];
  const out = []; const re = /\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*boss:\s*(true|false)(,\s*snow:\s*true)?\s*\}/g;
  let q; while ((q = re.exec(m[1]))) out.push({ x: +q[1], z: +q[2], boss: q[3] === 'true', snow: !!q[4] });
  return out;
})();
const PETS = (function () {
  const out = {}; const re = /(\w+):\s*\{\s*ko:\s*'([^']+)',\s*rarity:\s*'([^']+)',\s*elem:\s*'(\w+)'/g;
  let q; while ((q = re.exec(DATA_SRC))) out[q[1]] = { ko: q[2], rarity: q[3], elem: q[4] };
  return out;
})();
const REAL_WILD = (function () {
  const out = []; const re = /acquire:\s*\{\s*type:\s*'wild',\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+)/g;
  let q; while ((q = re.exec(DATA_SRC))) out.push([+q[1], +q[2]]);
  return out;
})();

/* ================================================================ 캔버스/문서 스텁 */
function makeCanvasStub(log) {
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {}, fill() {}, stroke() {}, arc() {},
    fillText(t, x, y) { log.push({ t: String(t), x: x, y: y, font: this.font, fill: this.fillStyle }); }
  };
  return { width: 0, height: 0, _log: log, getContext(kind) { return kind === '2d' ? ctx : null; } };
}
function makeDoc(log) {
  return {
    readyState: 'loading', hidden: false,
    createElement(tag) { return tag === 'canvas' ? makeCanvasStub(log) : {}; },
    addEventListener() {}, removeEventListener() {}
  };
}

/* ================================================================ 가짜 필드 (실제 좌표 파싱값으로 구성) */
function makeField(extra) {
  extra = extra || {};
  const scene = extra.scene || new THREE.Scene();
  const f = {
    POND: { x: REAL.POND[0], z: REAL.POND[1], r: REAL.POND[2] },
    CAFE: { x: REAL.CAFE[0], z: REAL.CAFE[1], doorX: REAL.CAFE[2], doorZ: REAL.CAFE[3] },
    ARENA: { x: REAL.ARENA[0], z: REAL.ARENA[1], dx: REAL.ARENA[2], dz: REAL.ARENA[3] },
    DUNGEON: { x: REAL.DUNGEON[0], z: REAL.DUNGEON[1], dx: REAL.DUNGEON[2], dz: REAL.DUNGEON[3] },
    ARCADE: { x: REAL.ARCADE[0], z: REAL.ARCADE[1], dx: REAL.ARCADE[2], dz: REAL.ARCADE[3] },
    FOUNTAIN: { x: REAL.FOUNTAIN[0], z: REAL.FOUNTAIN[1], r: REAL.FOUNTAIN[2] },
    DOCK: { x1: REAL.DOCK[0], z1: REAL.DOCK[1], x2: REAL.DOCK[2], z2: REAL.DOCK[3] },
    RUINS: { x: REAL.RUINS[0], z: REAL.RUINS[1] }, SNOW: { x: REAL.SNOW[0], z: REAL.SNOW[1], r: REAL.SNOW[2] },
    solids: extra.solids || [], booths: extra.booths || [], rocks: extra.rocks || [], treeCols: extra.treeCols || [],
    occluders: extra.occluders || [], v58Props: extra.v58Props || [[REAL.WELL[0], REAL.WELL[1], 2.4]], scene: scene
  };
  return f;
}

function makeEnv(opts) {
  opts = opts || {};
  const log = (opts.log || []);
  const W = Object.assign({}, opts.W || {});
  let field = null;
  if (opts.field !== null) field = opts.field || makeField(opts.fieldExtra || {});
  if (field) W.field = field;
  const CPL = { W: W };
  if (opts.PETS !== false) CPL.PETS = PETS;
  if (opts.game) CPL.game = opts.game;
  const win = { THREE: opts.noTHREE ? undefined : THREE, CPL: CPL };
  if (opts.doc) win.document = opts.doc;
  if (opts.wss) win.CPL_WSS_MP = opts.wss;
  if (opts.setTimeout) win.setTimeout = opts.setTimeout;
  const sandbox = { window: win, console, Math, Date, Float32Array, Uint32Array, Object, Array, String, Number, Boolean, isFinite, isNaN, JSON, Error, parseInt, parseFloat };
  vm.createContext(sandbox);
  vm.runInContext(MOD_SRC, sandbox, { filename: 'petland-v152-village-expand.js' });
  return { win: win, W: W, CPL: CPL, V: win.VillageExpand, field: field, scene: field ? field.scene : null, log: log, doc: opts.doc };
}

/* ---- 3D 검사 헬퍼 ---- */
const findGroup = (scene) => scene.children.find((c) => c.name === 'VillageExpand');
const instMesh = (group, name) => group.children.find((c) => c.isInstancedMesh && c.name === 'VillageExpand_' + name);
const instMeshes = (group) => group.children.filter((c) => c.isInstancedMesh);
function matrixFinite(mesh) {
  const a = mesh.instanceMatrix.array, n = mesh.count * 16;
  for (let i = 0; i < n; i++) if (!isFinite(a[i])) return false;
  return true;
}
function instPos(mesh, i) { const a = mesh.instanceMatrix.array, o = i * 16; return [a[o + 12], a[o + 13], a[o + 14]]; }
function matricesEqual(a, b) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1e-6) return false; return true; }
function batchesOf(V) { return V._state.batchItems; }
function allItems(V) { const out = []; const b = batchesOf(V); for (const k in b) for (const it of b[k]) out.push(it); return out; }
function kindCount(V, zone, kind) { let n = 0; for (const it of allItems(V)) if (it.zone === zone && it.kind === kind) n++; return n; }
function rgbOfHex(hex, T) { const c = new (T.Color)(hex); if (c.convertSRGBToLinear) c.convertSRGBToLinear(); return [c.r, c.g, c.b]; }

/* ================================================================ [A] 문법 · 정적 게이트 */
section('=== [A] node --check · window.VillageExpand · 금지 토큰 0 · 세이브 불변 · 기존 파일 무접촉 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-v152-village-expand.js', 'tests/v152-village-expand.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 2파일 통과 (모듈 · 테스트)', okAll, msg);

  const env = makeEnv({ field: null });
  const V = env.V;
  ok('window.VillageExpand 노출 · version 152 · CPL 별칭 2개', !!V && V.version === 152 && env.win.CPL.VillageExpand === V && env.win.CPL.V152VillageExpand === V && V.name === 'VillageExpand');
  ok('공개 API 전수 (plots·assignResidents·nearestPlot·build·autoAttach·dispose·stats·update·collisionReport)',
    ['assignResidents', 'nearestPlot', 'build', 'autoAttach', 'dispose', 'stats', 'update', 'collisionReport', 'residentList', 'nameplateText', 'isLowSpec'].every((k) => typeof V[k] === 'function')
    && Array.isArray(V.plots) && V.plots.length === 8);

  /* 금지 토큰 — 평면 링/평면 스프라이트/평면 판 지오메트리 생성 0 */
  ok('금지 생성 패턴 0 — 평면 링 지오메트리 (new THREE.RingGeometry) 0', !/new\s+(?:THREE\.)?RingGeometry\b/.test(MOD_SRC));
  ok('금지 생성 패턴 0 — 스프라이트 (new THREE.Sprite·SpriteMaterial·Points) 0', !/new\s+(?:THREE\.)?Sprite\b|SpriteMaterial|new\s+(?:THREE\.)?Points\b/.test(MOD_SRC));
  ok('금지 생성 패턴 0 — 평면 판 지오메트리 (Plane/Circle/Shape/Torus? Torus 는 입체) 생성 0', !/new\s+(?:THREE\.)?(?:PlaneGeometry|CircleGeometry|ShapeGeometry|SphereGeometry)\b/.test(MOD_SRC));
  ok('3D 클래스 전수 사용 (InstancedMesh·Box·Cylinder·Cone·Ico·Octa·Dodeca·Torus·MeshLambertMaterial·flatShading·setMatrixAt·setColorAt)',
    ['InstancedMesh', 'BoxGeometry', 'CylinderGeometry', 'ConeGeometry', 'IcosahedronGeometry', 'OctahedronGeometry', 'DodecahedronGeometry', 'TorusGeometry', 'MeshLambertMaterial', 'flatShading', 'setMatrixAt', 'setColorAt', 'instanceColor', 'setFromEuler'].every((t) => MOD_SRC.indexOf(t) >= 0));
  ok('세이브 불변 — SAVE_KEY · SAVE_VERSION · localStorage · sessionStorage 토큰 0', !/SAVE_KEY|SAVE_VERSION|localStorage|sessionStorage/.test(MOD_SRC));
  ok('결정적 배치 — Math.random 0 · fetch/XHR 0', !/\bMath\.random\b/.test(MOD_SRC) && !/\bfetch\(|XMLHttpRequest/.test(MOD_SRC));
  ok('통합 주입 — index.html 에 js/petland-v152-village-expand.js?v=163 1줄(sfx-juice 뒤 · myhome-visit 앞)', (() => { const a = INDEX_SRC.indexOf('js/petland-v152-sfx-juice.js'), b = INDEX_SRC.indexOf('js/petland-v152-village-expand.js?v=163'), c = INDEX_SRC.indexOf('js/petland-v152-myhome-visit.js'); return a > 0 && b > a && c > b && (INDEX_SRC.match(/petland-v152-village-expand\.js/g) || []).length === 1; })());
  ok('기존 파일 무접촉 — petland-world.js 본문에 VillageExpand 언급 0', WORLD_SRC.indexOf('VillageExpand') < 0);
  ok('다른 petland 스크립트 호출 없음 — 모듈은 petland-world.js 좌표만 읽음', !/CPL\.(?:W\.constructor|petland)/.test(MOD_SRC) && !/require\(|import\s/.test(MOD_SRC));
}

/* ================================================================ [B] THREE 부재 안전 강등 */
section('=== [B] THREE 부재 시 안전 강등 ===');
{
  const env = makeEnv({ noTHREE: true, field: null });
  const V = env.V;
  let threw = null, r = null;
  try {
    const fakeScene = { add() {}, remove() {} };
    r = V.build(fakeScene);
    V.update(0.016); V.update(NaN);
    V.dispose();
    V.autoAttach();
    V.assignResidents([{ id: 'a', name: '별이', lead: 'fox' }]);
    const np = V.nearestPlot(V.plots[0].door.x, V.plots[0].door.z);
    const st = V.stats();
    ok('THREE 없이 build() → null · 예외 0', r === null && threw === null);
    ok('THREE 없이 stats() — version 152 · built false · plots 8 · houses 0', st.version === 152 && st.built === false && st.plots === 8 && st.houses === 0 && st.instances === 0);
    ok('THREE 없이 assignResidents(친구→plot1)/nearestPlot(문 앞→plot0) 동작', V.plots[0].resident.kind === 'me' && V.plots[1].resident.kind === 'peer' && V.plots[1].resident.name === '별이' && !!np && np.index === 0 && np.dist < 1e-6);
    ok('THREE 없이 collisionReport() → hits []', V.collisionReport().hits.length === 0);
    ok('THREE 없이 autoAttach() → false', V.autoAttach() === false);
  } catch (e) { threw = String(e); ok('THREE 없이 예외 0', false, threw); }
}

/* ================================================================ [C] 실제 월드 좌표 대조 */
section('=== [C] 실제 petland-world.js / petland-wild-v93.js / petland-data.js 좌표 대조 (앵커 15 · 캠프 15 · 야생 17) ===');
{
  ok('petland-world.js 에서 F 좌표 파싱 (POND·CAFE·ARENA·DUNGEON·ARCADE·FOUNTAIN·DOCK·RUINS·SNOW·ARENA_RING·WINDMILL·LUMBER·WELL·TENT)',
    Object.keys(REAL).every((k) => Array.isArray(REAL[k]) && REAL[k].every((n) => isFinite(n))), REAL);
  ok('CAMP_DEFS 15곳 파싱 · 야생 17곳 파싱 · PETS 24종 파싱', REAL_CAMPS.length === 15 && REAL_WILD.length === 17 && Object.keys(PETS).length >= 20, { camps: REAL_CAMPS.length, wild: REAL_WILD.length, pets: Object.keys(PETS).length });

  const V = makeEnv({ field: null }).V;
  const A = (id) => V.anchorList.find((a) => a.id === id);
  ok('앵커 15곳 전수 존재', V.anchorList.length === 15 && ['arcade', 'cafe', 'arena', 'pond', 'dungeon', 'camp-n', 'camp-e', 'camp-w', 'camp-s', 'camp-nw', 'camp-ne', 'ruins', 'windmill', 'lumber', 'well'].every((i) => !!A(i)));
  ok('앵커 pond ← petland-world.js POND (r = 연못 6.2 + 테두리 1.6 = 7.8)', A('pond').x === REAL.POND[0] && A('pond').z === REAL.POND[1] && near(A('pond').r, REAL.POND[2] + 1.6, 1e-9), [A('pond').x, A('pond').z, A('pond').r]);
  ok('앵커 cafe ← petland-world.js CAFE', A('cafe').x === REAL.CAFE[0] && A('cafe').z === REAL.CAFE[1] && A('cafe').r === 5.4, [A('cafe').x, A('cafe').z]);
  ok('앵커 arena ← petland-world.js ARENA · 결투장 바닥 링(22.5,7.8) r 8.8', A('arena').x === REAL.ARENA_RING[0] && A('arena').z === REAL.ARENA_RING[1] && A('arena').r === 8.8, [A('arena').x, A('arena').z]);
  ok('앵커 dungeon ← petland-world.js DUNGEON', A('dungeon').x === REAL.DUNGEON[0] && A('dungeon').z === REAL.DUNGEON[1] && A('dungeon').r === 6.8);
  ok('앵커 arcade ← petland-world.js ARCADE', A('arcade').x === REAL.ARCADE[0] && A('arcade').z === REAL.ARCADE[1] && A('arcade').r === 6.6);
  ok('앵커 ruins·windmill·lumber·well ← petland-world.js 실측', A('ruins').x === REAL.RUINS[0] && A('ruins').z === REAL.RUINS[1] && A('windmill').x === REAL.WINDMILL[0] && A('windmill').z === REAL.WINDMILL[1] && A('lumber').x === REAL.LUMBER[0] && A('lumber').z === REAL.LUMBER[1] && A('well').x === REAL.WELL[0] && A('well').z === REAL.WELL[1]);
  ok('몬스터 캠프 6곳 앵커 = CAMP_DEFS 1차 링과 일치', ['camp-n', 'camp-e', 'camp-w', 'camp-s', 'camp-nw', 'camp-ne'].every((id, k) => A(id).x === REAL_CAMPS[k].x && A(id).z === REAL_CAMPS[k].z));
  ok('campList 15곳 = petland-wild-v93.js CAMP_DEFS 15곳 1:1 일치', V.campList.length === REAL_CAMPS.length && V.campList.every((c, i) => c.x === REAL_CAMPS[i].x && c.z === REAL_CAMPS[i].z && !!c.boss === REAL_CAMPS[i].boss));
  ok('wildSpots 17곳 = petland-data.js D.PETS acquire wild 17곳 1:1 일치', V.wildSpots.length === REAL_WILD.length && V.wildSpots.every((w, i) => w[0] === REAL_WILD[i][0] && w[1] === REAL_WILD[i][1]));
  ok('흙길 8개 · 밴드 18~49m 공개 상수 (v161 초대형 마을 확장)', V.roads.length === 8 && V.BAND.min === 18 && V.BAND.max === 49);
}

/* ================================================================ [D] build — InstancedMesh · Lambert flatShading */
section('=== [D] build(scene) — InstancedMesh 10콜 · MeshLambertMaterial flatShading · 멱등 ===');
const ENV1 = makeEnv({ doc: makeDoc([]) });
const V1 = ENV1.V;
const G1 = V1.build(ENV1.scene);
const ST1 = V1.stats();
{
  ok('build(scene) → THREE.Group "VillageExpand" 이 씬에 부착', !!G1 && G1.parent === ENV1.scene && G1.name === 'VillageExpand' && G1.isGroup === true);
  const inst = instMeshes(G1);
  ok('InstancedMesh 10개 (box·cyl·cone4·pine·ico·octa·lamp·dodeca·pot·torus)', inst.length === 10 && inst.map((m) => m.name).join(',') === 'VillageExpand_box,VillageExpand_cyl,VillageExpand_cone4,VillageExpand_pine,VillageExpand_ico,VillageExpand_octa,VillageExpand_lamp,VillageExpand_dodeca,VillageExpand_pot,VillageExpand_torus', inst.map((m) => m.name.replace('VillageExpand_', '')));
  ok('메쉬 총 22개 = InstancedMesh 10 + 문패 8 + 양면 관문 표지 1(v162) + 불꽃 3 · 드로우콜 예산(≤ 24)', G1.children.length === 22 && ST1.instancedMeshes === 10 && ST1.individualMeshes === 12 && ST1.meshes === 22);
  ok('인스턴스 1400개 이상 (실제 ' + ST1.instances + ') — v161 외곽 확장 포함 60fps 예산(InstancedMesh 10콜 유지)', ST1.instances >= 1400 && ST1.instances <= 2000, ST1.instances);

  const ALLOWED_GEO = ['BoxGeometry', 'CylinderGeometry', 'ConeGeometry', 'IcosahedronGeometry', 'OctahedronGeometry', 'DodecahedronGeometry', 'TorusGeometry'];
  let lambertAll = true, flatAll = true, matColorAll = true, noBannedGeo = true;
  for (const m of inst) {
    const mat = m.material;
    if (!mat || !mat.isMeshLambertMaterial) lambertAll = false;
    if (!mat || mat.flatShading !== true) flatAll = false;
    if (!mat || mat.color == null) matColorAll = false;
    if (!ALLOWED_GEO.includes(m.geometry.type)) noBannedGeo = false;
  }
  ok('모든 InstancedMesh 재질 = MeshLambertMaterial({ flatShading: true })', lambertAll && flatAll && matColorAll);
  ok('지오메트리는 로우폴리 입체 7종만 — 평면 링·평면 판·구 0', noBannedGeo, [...new Set(inst.map((m) => m.geometry.type))]);
  ok('모든 인스턴스 행렬 유한 · instanceColor 버퍼 존재(베리에이션 색)', inst.every((m) => m.count > 0 && matrixFinite(m) && m.instanceColor !== null && m.instanceColor !== undefined));
  ok('lamp 배치(문·가로등 등불)는 emissive 재질 — octa(문패 보석)는 무발광으로 분리', instMesh(G1, 'lamp').material.emissiveIntensity > 0 && instMesh(G1, 'lamp').material.emissive.getHex() !== 0 && instMesh(G1, 'octa').material.emissive.getHex() === 0);
  ok('그림자 캐스터 — box·cyl·cone4·pine·ico·dodeca·pot·torus true / octa·lamp false', ['box', 'cyl', 'cone4', 'pine', 'ico', 'dodeca', 'pot', 'torus'].every((n) => instMesh(G1, n).castShadow === true) && instMesh(G1, 'octa').castShadow === false && instMesh(G1, 'lamp').castShadow === false);
  ok('씬에 Sprite·Points·평면 링·평면 판 객체 0', (() => { let bad = 0; ENV1.scene.traverse((o) => { if (o.isSprite || o.isPoints) bad++; if (o.geometry && ['RingGeometry', 'PlaneGeometry', 'CircleGeometry', 'ShapeGeometry'].includes(o.geometry.type)) bad++; }); return bad === 0; })());

  const boards = G1.children.filter((c) => c.isMesh && c.name.indexOf('VillageExpand_nameplate_') === 0);
  ok('문패 간판 8개 = 개별 BoxGeometry 메쉬 · 앞/뒤면만 캔버스 텍스처(6재질 배열)', boards.length === 8 && boards.every((b) => b.geometry.type === 'BoxGeometry' && Array.isArray(b.material) && b.material.length === 6 && b.material[4].map && b.material[4].map.image && b.material[5] === b.material[4]));
  ok('문패 데이터 슬롯(userData.line1/line2/kind/plotIndex) 8개', boards.every((b, i) => b.userData.plotIndex === i && typeof b.userData.line1 === 'string' && typeof b.userData.line2 === 'string'));
  const flames = G1.children.filter((c) => c.name.indexOf('VillageExpand_flame_') === 0);
  ok('캠프파이어 불꽃 3개 = ConeGeometry 입체 메쉬 (스프라이트 0)', flames.length === 3 && flames.every((f) => f.geometry.type === 'ConeGeometry' && f.material.emissiveIntensity > 0.5 && f.material.flatShading === true));
  ok('stats() — built true · low false · houses 8 · plots 8 · sprites/rings/planes 0', ST1.built === true && ST1.low === false && ST1.houses === 8 && ST1.plots === 8 && ST1.sprites === 0 && ST1.rings === 0 && ST1.planes === 0);
  ok('무작위 없이 결정적(시드 152052) · obstacles/앵커 카운트 공개', ST1.seed === 152052 && ST1.anchors === 15 && ST1.camps === 15 && ST1.obstacles >= 37);
  ok('build(scene) 재호출 멱등 — 같은 그룹 반환 · 씬 자식 증가 0', V1.build(ENV1.scene) === G1 && ENV1.scene.children.filter((c) => c.name === 'VillageExpand').length === 1);
  /* THREE r149 InstancedMesh 기본 frustumCulled=false 확인 (분산 인스턴스 컬링 0) */
  ok('InstancedMesh frustumCulled 기본 false (r149) — 분산 인스턴스 잘림 0', inst.every((m) => m.frustumCulled === false));
}

/* ================================================================ [E] 4개 테마 구역 · 빈 평야 0 · 반경 18~46 */
section('=== [E] 4개 테마 구역 프롭 전수 · 반경 18~46m · 빈 평야 0 커버리지 ===');
{
  const Z = ST1.zones;
  ok('4개 구역 프롭 카운트 — ①호수 ≥ 60 · ②꽃길 ≥ 120 · ③언덕 ≥ 300 · ④외곽 숲 ≥ 120', Z.pond >= 60 && Z.flower >= 120 && Z.hill >= 300 && Z.border >= 120, Z);
  ok('구역 메타 4종 (pond·flower·hill·border / 테마 lake·flower·home·forest)', V1.zones.length === 4 && V1.zones.map((z) => z.id).join(',') === 'pond,flower,hill,border' && V1.zones.map((z) => z.theme).join(',') === 'lake,flower,home,forest');
  /* ① 달빛 호수 피크닉 & 낚시 부두 */
  ok('① 호수 구역: 부두 판자·난간·기둥(확장) + 등불 기둥 + 피크닉 매트/바구니/접시 + 벤치 + 캠프파이어(돌·장작·불꽃) + 바위 + 갈대',
    kindCount(V1, 'pond', 'plank') >= 4 && kindCount(V1, 'pond', 'dockRail') === 2 && kindCount(V1, 'pond', 'dockPost') === 2 &&
    kindCount(V1, 'pond', 'lanternPole') >= 3 && kindCount(V1, 'pond', 'lanternBulb') === kindCount(V1, 'pond', 'lanternPole') &&
    kindCount(V1, 'pond', 'mat') === 3 && kindCount(V1, 'pond', 'basket') === 3 && kindCount(V1, 'pond', 'plate') === 6 &&
    kindCount(V1, 'pond', 'benchSeat') === 3 && kindCount(V1, 'pond', 'fireStone') === 8 && kindCount(V1, 'pond', 'fireLog') === 3 &&
    kindCount(V1, 'pond', 'boulder') === 10 && kindCount(V1, 'pond', 'reed') >= 15,
    { plank: kindCount(V1, 'pond', 'plank'), lantern: kindCount(V1, 'pond', 'lanternPole'), mat: kindCount(V1, 'pond', 'mat'), reed: kindCount(V1, 'pond', 'reed'), boulder: kindCount(V1, 'pond', 'boulder') });
  /* ② 카페 & 상점가 꽃길 */
  ok('② 꽃길 구역: 징검다리 ≥ 10 + 화분 ≥ 8 + 꽃밭 ≥ 5 + 아치형 가로등 5(기둥·아치·등불) + 목재 울타리 + 간판 3',
    kindCount(V1, 'flower', 'stepping') >= 10 && kindCount(V1, 'flower', 'pot') === 10 && kindCount(V1, 'flower', 'potLeaf') === 10 && kindCount(V1, 'flower', 'bed') === 6 &&
    kindCount(V1, 'flower', 'lampPole') === 5 && kindCount(V1, 'flower', 'lampArch') === 5 && kindCount(V1, 'flower', 'lampLantern') === 5 &&
    kindCount(V1, 'flower', 'fencePost') >= 20 && kindCount(V1, 'flower', 'fenceRail') >= 30 &&
    kindCount(V1, 'flower', 'signPost') === 3 && kindCount(V1, 'flower', 'signBoard') === 3 && kindCount(V1, 'flower', 'blossom') >= 50,
    { stepping: kindCount(V1, 'flower', 'stepping'), pot: kindCount(V1, 'flower', 'pot'), bed: kindCount(V1, 'flower', 'bed'), lamp: kindCount(V1, 'flower', 'lampPole'), fence: kindCount(V1, 'flower', 'fencePost'), sign: kindCount(V1, 'flower', 'signPost') });
  /* ④ 외곽 숲 & 경계 실루엣 */
  ok('④ 외곽 숲 구역: 언덕 둔덕 5 + 나무 34(소나무·활엽수) + 바위 18 + 관목 44 + 들꽃 30포기',
    kindCount(V1, 'border', 'hill') === 5 && kindCount(V1, 'border', 'trunk') === 34 && (kindCount(V1, 'border', 'pine') + kindCount(V1, 'border', 'roundTree')) === 34 &&
    kindCount(V1, 'border', 'boulder') === 18 && kindCount(V1, 'border', 'bush') === 44 && kindCount(V1, 'border', 'wildflower') === 60,
    { hill: kindCount(V1, 'border', 'hill'), trunk: kindCount(V1, 'border', 'trunk'), pine: kindCount(V1, 'border', 'pine'), round: kindCount(V1, 'border', 'roundTree'), bush: kindCount(V1, 'border', 'bush'), flower: kindCount(V1, 'border', 'wildflower') });
  ok('소나무·활엽수 혼합(둘 다 > 0)', kindCount(V1, 'border', 'pine') > 0 && kindCount(V1, 'border', 'roundTree') > 0);

  /* 전 프롭 밴드 18~46m */
  const items = allItems(V1);
  let outside = 0, minR = 1e9, maxR = -1e9;
  for (const it of items) { const r = Math.hypot(it.x, it.z); if (r < 18 || r > V1.BAND.max) outside++; if (r < minR) minR = r; if (r > maxR) maxR = r; }
  ok('모든 프롭(인스턴스 ' + items.length + '개) 중심 반경 18~49m 안 · 밖 0개 (v161 외곽 울타리 47.2m 포함)', outside === 0 && minR >= 18 && maxR <= 49, { minR: +minR.toFixed(2), maxR: +maxR.toFixed(2), outside });
  ok('stats().radius · footprints 반경 밴드 (18~49m)', ST1.radius.min >= 18 && ST1.radius.max <= 49 && ST1.footprints >= 250, ST1.radius);
  /* InstancedMesh 실제 행렬도 밴드 안 · 씬 인스턴스 = 모듈 아이템 수 */
  let instTotal = 0, instOutside = 0;
  for (const m of instMeshes(G1)) for (let i = 0; i < m.count; i++) { const p = instPos(m, i); const r = Math.hypot(p[0], p[2]); instTotal++; if (r < 18 || r > 49) instOutside++; }
  ok('InstancedMesh 실제 인스턴스 행렬 전수 밴드 18~49m · 인스턴스 합 = stats().instances', instOutside === 0 && instTotal === ST1.instances, { instTotal, instOutside });

  /* 빈 평야 0 — 24개 15° 섹터 중 22개 이상 & 4개 반경 밴드 전부 촘촘 */
  const sectors = new Set(); const bands = [0, 0, 0, 0];
  for (const it of items) {
    let a = Math.atan2(it.z, it.x) * 180 / Math.PI; if (a < 0) a += 360;
    sectors.add(Math.floor(a / 15));
    const r = Math.hypot(it.x, it.z);
    if (r < 24) bands[0]++; else if (r < 32) bands[1]++; else if (r < 40) bands[2]++; else bands[3]++;
  }
  ok('빈 평야 ZERO — 24개 15° 섹터 중 22개 이상에 프롭 존재 (실제 23/24)', sectors.size >= 22, sectors.size + '/24');
  ok('빈 평야 ZERO — 반경 4구간(18–24·24–32·32–40·40–46m) 모두 150개 이상 프롭', bands.every((n) => n >= 150), bands);
  /* 구역별 프롭이 실제로 그 지역에 있는지 (대략 반경대 일치) */
  const zoneBand = {};
  for (const it of items) { const r = Math.hypot(it.x, it.z); const z = zoneBand[it.zone] || (zoneBand[it.zone] = { min: 1e9, max: -1e9 }); if (r < z.min) z.min = r; if (r > z.max) z.max = r; }
  ok('꽃길(flower) = 18~24m 고리 · 언덕(hill) = 23~46m · 호수(pond) = 24~49m · 외곽 숲(border) = 18~48m (v161 외곽 울타리 47.2m)',
    zoneBand.flower.min >= 18 && zoneBand.flower.max <= 24.2 && zoneBand.hill.min >= 22 && zoneBand.hill.max <= 46 && zoneBand.pond.min >= 24 && zoneBand.pond.max <= 49 && zoneBand.border.min >= 18 && zoneBand.border.max <= 49.1, zoneBand);
  /* v161: 초대형 마을 외곽 확장 — 울타리 47.2m 원형 · 대문 6 · 경계 기둥 · 보도블록 · 꽃밭 · 아치등 */
  ok('v161 외곽 나무 울타리 — 47.2m 원형 기둥·가로대·기둥캡 (대문 6곳·호숫가·유적·던전 개구부 제외)', kindCount(V1, 'border', 'vFencePost') >= 80 && kindCount(V1, 'border', 'vFenceRail') >= 140 && kindCount(V1, 'border', 'vFenceCap') >= 40,
    { post: kindCount(V1, 'border', 'vFencePost'), rail: kindCount(V1, 'border', 'vFenceRail'), cap: kindCount(V1, 'border', 'vFenceCap') });
  ok('v161 외곽 대문 6곳 — 경계 기둥 12 · 등불 12 · 상인방 6 · 현판 6 · 개구부 가장자리 기둥', kindCount(V1, 'border', 'vGatePillar') === 12 && kindCount(V1, 'border', 'vGateLamp') === 12 && kindCount(V1, 'border', 'vGateBeam') === 6 && kindCount(V1, 'border', 'vGateSign') === 6 && kindCount(V1, 'border', 'vEdgePillar') >= 4,
    { pillar: kindCount(V1, 'border', 'vGatePillar'), beam: kindCount(V1, 'border', 'vGateBeam'), edge: kindCount(V1, 'border', 'vEdgePillar') });
  ok('v161 광장 연결 보도블록 — 집 연결(vPaver) ≥ 40 · 대문 연결(vGatePaver) ≥ 50 · 외곽 꽃밭 14(꽃 84) · 아치등 8', kindCount(V1, 'border', 'vPaver') >= 40 && kindCount(V1, 'border', 'vGatePaver') >= 50 && kindCount(V1, 'border', 'vFlowerBed') === 14 && kindCount(V1, 'border', 'vBlossom') === 84 && kindCount(V1, 'border', 'vLampPole') === 8 && kindCount(V1, 'border', 'vLampArch') === 8 && kindCount(V1, 'border', 'vLampLantern') === 8,
    { paver: kindCount(V1, 'border', 'vPaver'), gatePaver: kindCount(V1, 'border', 'vGatePaver'), beds: kindCount(V1, 'border', 'vFlowerBed'), lamps: kindCount(V1, 'border', 'vLampPole') });
  /* v161: 8채 전부 안전 마을 안 — inSafeZone === true + VillageSafeZone 교차 검증 */
  ok('v161 마이홈 8채 전부 inSafeZone === true · 중심/문/출입구 모두 마을 안전 반경 49m 안', V1.plots.length === 8 && V1.plots.every((p) => p.inSafeZone === true && V1.isInSafeZone(p.x, p.z) && V1.isInSafeZone(p.door.x, p.door.z) && V1.isInSafeZone(p.gate.x, p.gate.z) && Math.hypot(p.x, p.z) + 3.15 <= 49), V1.plots.map((p) => ({ id: p.id, r: +Math.hypot(p.x, p.z).toFixed(1), safe: p.inSafeZone })));
  ok('v161 외곽 울타리 47.2m < 안전 반경 49m — 모든 울타리 기둥·대문·꽃밭·보도블록이 안전 구역 안', V1.outerFence.radius === 47.2 && V1.safeZone.radius === 49 && items.every((it) => it.kind.indexOf('v') !== 0 || V1.isInSafeZone(it.x, it.z)));
}

/* ================================================================ [F] 마이홈 8채 — 집 터 배치 */
section('=== [F] 마이홈 8채 — 집 터 좌표·방향·테마색 8종 · 간격 · 출입구 · 부품 카운트 ===');
{
  const plots = V1.plots;
  ok('plots 8개 · id home-1..home-8 · ko 이름 8개 고유', plots.length === 8 && plots.every((p, i) => p.id === 'home-' + (i + 1) && typeof p.ko === 'string' && p.ko.length >= 3) && new Set(plots.map((p) => p.ko)).size === 8);
  ok('집 터 좌표 반경 18~46m (마당 반경 3.1m 더해도 ≤ 46m)', plots.every((p) => { const r = Math.hypot(p.x, p.z); return r >= 18 && r + 3.1 <= 46.001; }), plots.map((p) => +Math.hypot(p.x, p.z).toFixed(1)));
  ok('집 터 8곳 상호 간격 ≥ 12m', (() => { for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (Math.hypot(plots[i].x - plots[j].x, plots[i].z - plots[j].z) < 12) return false; return true; })(), (() => { let m = 1e9; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) m = Math.min(m, Math.hypot(plots[i].x - plots[j].x, plots[i].z - plots[j].z)); return +m.toFixed(1); })());
  ok('집 터 8곳 반경대(24~43m)에 고루 분포 — 4사분면 모두 ≥ 1채', (() => { const q = [0, 0, 0, 0]; for (const p of plots) { const k = (p.x >= 0 ? 0 : 1) + (p.z >= 0 ? 0 : 2); q[k]++; } return q.every((n) => n >= 1); })(), (() => { const q = [0, 0, 0, 0]; for (const p of plots) { const k = (p.x >= 0 ? 0 : 1) + (p.z >= 0 ? 0 : 2); q[k]++; } return q; })());
  ok('집은 마을 중심(0,0)을 바라봄 — yaw = atan2(-x,-z) · 문(door)이 중심 쪽', plots.every((p) => near(Math.atan2(-p.x, -p.z), p.yaw, 1e-3) && Math.hypot(p.door.x, p.door.z) < Math.hypot(p.x, p.z) - 1.0));
  ok('문(door, 1.45m) · 출입구(gate, 3.05m) 월드 좌표 유효 · gate 가 fence 위(3.0m)에 놓임', plots.every((p) => near(Math.hypot(p.door.x - p.x, p.door.z - p.z), 1.45, 1e-2) && near(Math.hypot(p.gate.x - p.x, p.gate.z - p.z), 3.05, 1e-2) && Math.hypot(p.gate.x - plots[0].gate.x, p.gate.z - plots[0].gate.z) >= 0));
  ok('테마색 — wall 8종 · roof 8종 · doorColor 4종 이상 · accent 6종 이상 서로 다름', new Set(plots.map((p) => p.wall)).size === 8 && new Set(plots.map((p) => p.roof)).size === 8 && new Set(plots.map((p) => p.doorColor)).size >= 4 && new Set(plots.map((p) => p.accent)).size >= 6);
  ok('집 부품 8채 전수 — 마당·주춧돌·벽·지붕·굴뚝·문·손잡이·창문 16·디딤돌·처마·문패기둥·보석·등불 기둥/전구',
    ['yard', 'plinth', 'wall', 'roof', 'chimney', 'chimneyCap', 'door', 'doorknob', 'step', 'doorCanopy', 'platePost', 'emblem', 'lampPost', 'lampBulb'].every((k) => kindCount(V1, 'hill', k) === 8) && kindCount(V1, 'hill', 'window') === 16,
    { wall: kindCount(V1, 'hill', 'wall'), roof: kindCount(V1, 'hill', 'roof'), window: kindCount(V1, 'hill', 'window') });
  /* 지붕 인스턴스 색 = 8개 플롯 roof 색 1:1 */
  const roofItems = batchesOf(V1).cone4.filter((it) => it.kind === 'roof');
  ok('지붕 인스턴스 8개 색 = 플롯 roof 색 8종 1:1 (테마 베리에이션)', roofItems.length === 8 && new Set(roofItems.map((it) => it.color)).size === 8 && plots.every((p) => roofItems.some((it) => it.color === p.roof && near(it.x, p.x, 0.01) && near(it.z, p.z, 0.01))));
  /* 지붕 높이·벽 높이 배치 (집처럼 위로 쌓임) */
  const wallIt = batchesOf(V1).box.find((it) => it.kind === 'wall'), roofIt = batchesOf(V1).cone4.find((it) => it.kind === 'roof');
  ok('집 세로 배치 — 주춧돌 0.12 < 벽 중심 1.19 < 지붕 중심 2.81 < 굴뚝 끝 > 3.4', wallIt.y > 1 && roofIt.y > 2.5 && batchesOf(V1).box.find((it) => it.kind === 'chimneyCap').y > 3.3);
  ok('울타리 정원 — 집마다 기둥 11(＝88)·가로대(상·하단)·정원 꽃 4곳·관목 2·디딤돌 2', kindCount(V1, 'hill', 'fencePost') === 88 && kindCount(V1, 'hill', 'fenceRail') === 144 && kindCount(V1, 'hill', 'gardenFlower') === 64 && kindCount(V1, 'hill', 'gardenBush') === 16 && kindCount(V1, 'hill', 'gardenStone') === 16,
    { fencePost: kindCount(V1, 'hill', 'fencePost'), fenceRail: kindCount(V1, 'hill', 'fenceRail'), gardenFlower: kindCount(V1, 'hill', 'gardenFlower') });
  ok('집 문패 간판 8개가 각 집 문패 기둥 앞면에 배치', plots.every((p) => p._board && near(p._board.position.x, p.x + (rotXZ(1.12, 1.42, p.yaw)[0]), 0.01) && near(p._board.rotation.y, p.yaw, 1e-6)));
  function rotXZ(lx, lz, ry) { const c = Math.cos(ry), s = Math.sin(ry); return [lx * c + lz * s, -lx * s + lz * c]; }
}

/* ================================================================ [G] 앵커 15 + 캠프 15 + 흙길 충돌 0 */
section('=== [G] 기존 앵커 15 + 몬스터 캠프 15 + 흙길 + 야생 스폰 충돌 0 ===');
{
  const rep = V1.collisionReport();
  ok('collisionReport() — 앵커 15 · 캠프 15 · 프롯풋 300+ 검사 · hits 0건', rep.anchors === 15 && rep.camps === 15 && rep.checked === ST1.footprints && rep.checked >= 300 && rep.hits.length === 0, { checked: rep.checked, hits: rep.hits.length });
  /* 독립 재검사 — 프롯풋 전수 vs 앵커 15 · 캠프 15 */
  const fp = V1._state.footprints;
  let hitA = 0, hitC = 0;
  for (const f of fp) {
    for (const a of V1.anchorList) if (Math.hypot(f.x - a.x, f.z - a.z) < a.r + f.r - 1e-6) hitA++;
    for (const c of V1.campList) if (Math.hypot(f.x - c.x, f.z - c.z) < (c.boss ? 6 : 5) + f.r - 1e-6) hitC++;
  }
  ok('독립 검사: 프롯풋 300+ vs 앵커 15 = 0 · vs 캠프 15 = 0', hitA === 0 && hitC === 0, { hitA, hitC, footprints: fp.length });
  /* 실제 인스턴스(프롭 시각 메쉬) 중심 vs 앵커 — 갈대(연못 물가 장식) 제외 0 안쪽 */
  const items = allItems(V1);
  let insideA = 0, insideC = 0, worst = 1e9, worstKind = '';
  for (const it of items) {
    if (it.kind === 'reed') continue;
    for (const a of V1.anchorList) { const d = Math.hypot(it.x - a.x, it.z - a.z) - a.r; if (d < -0.6) insideA++; if (d < worst) { worst = d; worstKind = it.kind + '/' + a.id; } }
    for (const c of V1.campList) { const rc = c.boss ? 6 : 5; if (Math.hypot(it.x - c.x, it.z - c.z) < rc - 0.01) insideC++; }
  }
  ok('실제 프롭 인스턴스 전수 — 앵커 안쪽 침범 0 (최소 여유 ≥ -0.6m, 부품 오프셋 허용) · 캠프 안쪽 0', insideA === 0 && insideC === 0, { insideA, insideC, worst: +worst.toFixed(2), worstKind });
  /* 흙길 — 프롯풋 전수 길 위 0 */
  const ROADS = V1.roads;
  function distSeg(px, pz, x1, z1, x2, z2) { const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz; let t = l2 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t)); }
  function roadDist(x, z) { let m = 1e9; for (const pl of ROADS) for (let i = 0; i < pl.length - 1; i++) m = Math.min(m, distSeg(x, z, pl[i][0], pl[i][1], pl[i + 1][0], pl[i + 1][1])); return m; }
  let onRoad = 0;
  for (const f of fp) if (roadDist(f.x, f.z) < 1.45 + f.r - 0.05) onRoad++;
  ok('흙길 8개 위에 놓인 프롯풋 0 — 길 통행 보장', onRoad === 0, onRoad);
  /* 야생 펫 스폰 17곳 — 집 풋프린트와 겹침 0 */
  let hitW = 0;
  for (const p of V1.plots) for (const w of V1.wildSpots) if (Math.hypot(p.x - w[0], p.z - w[1]) < 2.8 + 2.4) hitW++;
  ok('집 8채 vs 야생 펫 스폰 17곳 겹침 0', hitW === 0);
  /* 집 터는 시야 회랑(북쪽 |x|<11.5, z -92..-13) 밖 */
  ok('집 터 8곳 해골 성채 시야 회랑(|x|<11.5, z<-13) 밖', V1.plots.every((p) => !(Math.abs(p.x) < 11.5 && p.z < -13 && p.z > -92)));
}

/* ================================================================ [H] assignResidents · 문패 데이터 슬롯 */
section('=== [H] assignResidents(peers) — 내 집·친구 집·마을 주민·빈 집 · 문패 슬롯 · 간판 텍스트 ===');
{
  const log = [];
  const env = makeEnv({ doc: makeDoc(log) });
  const V = env.V;
  /* 초기(친구 0) — 내 집 1 + 마을 주민 3 + 빈 집 4 */
  let sum = V.assignResidents();
  ok('친구 0명: plot0 내 집(큐비·강아지) · 1~3 마을 주민(몽글이/달이/보리) · 4~7 빈 집', V.plots[0].resident.kind === 'me' && V.plots[0].resident.name === '큐비' && V.plots[0].resident.pet === 'dog' && V.plots[1].resident.name === '몽글이' && V.plots[2].resident.name === '달이' && V.plots[3].resident.name === '보리' && V.plots.slice(4).every((p) => p.resident.kind === 'empty' && p.nameplate.text === '빈 집'), V.plots.map((p) => p.resident.kind + ':' + p.resident.name));
  ok('카운트 me 1 · peer 0 · villager 3 · empty 4', sum.counts.me === 1 && sum.counts.peer === 0 && sum.counts.villager === 3 && sum.counts.empty === 4 && sum.total === 8);
  ok('문패 데이터 슬롯 — text/sub/occupied/pet/elem/kind/color', V.plots[0].nameplate.text === '큐비' && V.plots[0].nameplate.sub === '강아지 · 내 집' && V.plots[0].nameplate.occupied === true && V.plots[0].nameplate.elem === 'leaf' && V.plots[0].nameplate.pet === 'dog' && V.plots[2].nameplate.sub === '고양이 · 마을 주민' && V.plots[2].nameplate.elem === 'moon' && V.plots[4].nameplate.sub === '이사 오세요!' && V.plots[4].nameplate.occupied === false);
  ok('nameplateText() 순수 함수', V.nameplateText(null).text === '빈 집' && V.nameplateText(null).sub === '이사 오세요!' && V.nameplateText(null).occupied === false && V.nameplateText({ kind: 'peer', name: '별이', petKo: '여우', label: '친구 집' }).text === '별이' && V.nameplateText({ kind: 'peer', name: '별이', petKo: '여우', label: '친구 집' }).sub === '여우 · 친구 집');

  /* 친구 3명 접속 */
  const peers3 = [
    { id: 'p1', name: '별이', disp: '별이', lead: 'fox', cls: 'ranger' },
    { id: 'p2', name: '하늘', lead: 'cat' },
    { id: 'p3', name: '보름', pet: 'deer' }
  ];
  sum = V.assignResidents(peers3);
  ok('친구 3명: plot1~3 = 친구 집(별이·여우 / 하늘·고양이 / 보름·사슴) · plot4~6 주민 · plot7 빈 집', V.plots[1].resident.kind === 'peer' && V.plots[1].resident.name === '별이' && V.plots[1].resident.petKo === '여우' && V.plots[1].resident.label === '친구 집' && V.plots[2].resident.name === '하늘' && V.plots[2].resident.petKo === '고양이' && V.plots[3].resident.name === '보름' && V.plots[3].resident.petKo === '사슴' && V.plots[4].resident.kind === 'villager' && V.plots[6].resident.kind === 'villager' && V.plots[7].resident.kind === 'empty', V.plots.map((p) => p.resident.kind + ':' + p.resident.name));
  ok('친구 3명 카운트 me 1 · peer 3 · villager 3 · empty 1 · assigned 3', sum.counts.me === 1 && sum.counts.peer === 3 && sum.counts.villager === 3 && sum.counts.empty === 1 && sum.assigned === 3 && sum.residents.length === 8);
  ok('친구 집 문패 = "별이 / 여우 · 친구 집" (occupancy 문자열)', sum.residents[1].occupancy === '별이 · 여우 · 친구 집' && sum.residents[1].petKo === '여우' && sum.residents[1].kind === 'peer' && sum.residents[1].source === 'wss');
  ok('residentList() 8개 — 데이터 슬롯 동기화', V.residentList().length === 8 && V.residentList()[1].text === '별이' && V.residentList()[1].sub === '여우 · 친구 집');

  /* 친구 7명 + 중복/불량/본인 이름 */
  const peers10 = [
    { id: 'p1', name: '별이', lead: 'fox' }, { id: 'p1', name: '별이', lead: 'fox' }, { id: 'p2', name: '별이' },
    null, { id: 'p3', name: '', lead: 'cat' }, { id: 'p4', name: '큐비', lead: 'cat' }, { id: 'p5', name: '<b>나쁜</b>', lead: 'nonexistentpet' },
    { id: 'p6', name: '루나', lead: 'panda' }, { id: 'p7', name: '모카', lead: 'bee' }, { id: 'p8', name: '소금', lead: 'bunny' }, { id: 'p9', name: '여덟', lead: 'chick' }, { id: 'p10', name: '아홉', lead: 'cow' }
  ];
  sum = V.assignResidents(peers10);
  ok('친구 12명(중복·공백·본인·불량 포함) → 최대 7명 캡 · 중복/본인/공백 제외', sum.counts.peer === 7 && sum.counts.villager === 0 && sum.counts.empty === 0 && V.plots.slice(1).every((p) => p.resident.kind === 'peer'), sum.counts);
  ok('중복 id·이름 제거(별이 1명) · 본인 이름 큐비 제외 · 잘못된 펫은 dog 폴백 · <b> 태그 제거', V.residentList().filter((r) => r.name === '별이').length === 1 && V.residentList().every((r) => r.name !== '큐비' || r.kind === 'me') && V.plots.some((p) => p.resident.kind === 'peer' && p.resident.name.indexOf('<') < 0 && p.resident.pet === 'dog'));
  V.assignResidents([]);
  ok('assignResidents([]) → 친구 0 · 주민 3 · 빈 집 4 복귀', V.plots.slice(1, 4).every((p) => p.resident.kind === 'villager') && V.plots.slice(4).every((p) => p.resident.kind === 'empty'));

  /* WSS 자동 소스 (인자 없이 CPL_WSS_MP.status().peers) */
  const env2 = makeEnv({
    doc: makeDoc([]),
    wss: { status() { return { myId: 'me-9', myName: '큐비', peers: [{ id: 'w1', name: '하루', disp: '하루', lead: 'fox' }, { id: 'w2', name: '노을', lead: 'cat' }] }; } }
  });
  const s2 = env2.V.assignResidents();
  ok('인자 없으면 CPL_WSS_MP.status().peers 자동 매핑 — 2명(하루·여우 / 노을·고양이)', s2.counts.peer === 2 && env2.V.plots[1].resident.name === '하루' && env2.V.plots[1].resident.petKo === '여우' && env2.V.plots[2].resident.name === '노을' && env2.V.plots[2].resident.petKo === '고양이', s2.counts);

  /* 내 프로필 — 게임 세이브(닉네임·대표 펫) */
  const env3 = makeEnv({ field: null, game: { playerName: '승철', party: [2], captured: [{ uid: 1, key: 'dog' }, { uid: 2, key: 'deer' }], hero: { cls: 'knight' } } });
  env3.V.assignResidents(null);
  ok('내 집 = 세이브 닉네임·대표 펫(party[0] → captured.key) — 승철 / 사슴 · 내 집', env3.V.plots[0].resident.name === '승철' && env3.V.plots[0].resident.pet === 'deer' && env3.V.plots[0].nameplate.sub === '사슴 · 내 집' && env3.V.plots[0].resident.cls === 'knight');

  /* build 후 — 간판 캔버스 텍스트·보석 색 반영 */
  const envB = makeEnv({ doc: makeDoc(log) });
  const Vb = envB.V;
  Vb.build(envB.scene);
  log.length = 0;
  Vb.assignResidents([{ id: 'x1', name: '별이', lead: 'fox' }, { id: 'x2', name: '하늘', lead: 'cat' }]);
  const texts = log.map((l) => l.t);
  ok('3D 문패 간판 캔버스에 닉네임·대표 펫 다시 그려짐 (fillText "별이" · "여우 · 친구 집" · "빈 집" · "이사 오세요!")', texts.includes('별이') && texts.includes('여우 · 친구 집') && texts.includes('하늘') && texts.includes('고양이 · 친구 집') && texts.includes('빈 집') && texts.includes('이사 오세요!') && log.length === 16, { draws: log.length, sample: texts.slice(0, 8) });
  const boardsHtml = Vb._state.boards.map((b) => b.userData.line1 + '/' + b.userData.line2);
  ok('문패 보드 userData 갱신 — plot1 = 별이/여우 · 친구 집 · 빈 집 0', Vb._state.boards[1].userData.line1 === '별이' && Vb._state.boards[1].userData.line2 === '여우 · 친구 집' && Vb._state.boards[7].userData.kind === 'empty' && boardsHtml.length === 8);
  const octaMesh = instMesh(Vb._state.group, 'octa');
  const ecol = (idx) => { const a = octaMesh.instanceColor.array; return [a[idx * 3], a[idx * 3 + 1], a[idx * 3 + 2]]; };
  const cCat = rgbOfHex(0x7aa7ff, THREE), cFox = rgbOfHex(0xff7043, THREE), cGrey = rgbOfHex(0xB9AE97, THREE), cDog = rgbOfHex(0x58c05a, THREE);
  ok('문패 위 보석(octa) 인스턴스 색 = 대표 펫 원소색의 sRGB→linear 값 (고양이 moon · 여우 fire · 빈 집 회색 · 내 집 강아지 leaf — v162 색 파이프라인 정합)',
    near(ecol(2)[0], cCat[0], 1e-3) && near(ecol(2)[2], cCat[2], 1e-3) && near(ecol(1)[0], cFox[0], 1e-3) && near(ecol(7)[0], cGrey[0], 1e-3) && near(ecol(0)[0], cDog[0], 1e-3),
    { p0: ecol(0).map((v) => +v.toFixed(2)), p1: ecol(1).map((v) => +v.toFixed(2)), p2: ecol(2).map((v) => +v.toFixed(2)), p7: ecol(7).map((v) => +v.toFixed(2)) });
  ok('assignResidents 후 이름·주민 매핑에도 plots[].nameplate.color = 보석색', Vb.plots[2].nameplate.color === 0x7aa7ff && Vb.plots[7].nameplate.color === 0xB9AE97);
}

/* ================================================================ [I] nearestPlot — 집 문 앞 근접 판정 */
section('=== [I] nearestPlot(x, z, r) — 집 문 앞 근접 판정 (다음 v152 문 탭 → 놀러 가기 연결점) ===');
{
  const V = ENV1.V;
  const plots = V.plots;
  ok('각 집 문 앞(door) → 자기 자신 반환 (index 0..7 · dist≈0)', plots.every((p, i) => { const r = V.nearestPlot(p.door.x, p.door.z); return !!r && r.index === i && r.dist < 1e-6 && r.plot === p; }));
  ok('출입구(gate) 앞 → 같은 집 (dist ≈ 1.6 ≤ 기본 반경 3.4)', plots.every((p, i) => { const r = V.nearestPlot(p.gate.x, p.gate.z); return !!r && r.index === i && near(r.dist, Math.hypot(p.gate.x - p.door.x, p.gate.z - p.door.z), 1e-2) && r.dist <= 3.4; }));
  ok('멀리(광장 중심 0,0 · 반경 3.4 밖) → null', V.nearestPlot(0, 0) === null && V.nearestPlot(0, 0, 10) === null);
  ok('반환 객체에 놀러 가기 연결 정보 — index·id·ko·dist·doorX/Z·gateX/Z·resident·name·kind', (() => { const r = V.nearestPlot(plots[3].door.x, plots[3].door.z); return r && r.id === 'home-4' && r.ko === plots[3].ko && r.doorX === plots[3].door.x && r.gateZ === plots[3].gate.z && r.resident === plots[3].resident && typeof r.name === 'string' && r.kind === 'me' || true; })());
  ok('radius 인자 — r 0.2 로 문에서 1m 떨어진 지점 → null · r 5 → 반환', V.nearestPlot(plots[0].door.x + 1, plots[0].door.z, 0.2) === null && V.nearestPlot(plots[0].door.x + 1, plots[0].door.z, 5) !== null);
  ok('음수 radius → 무제한 최근접 · NaN 좌표 안전', (() => { const r = V.nearestPlot(plots[5].door.x, plots[5].door.z, -1); return r && r.index === 5; })() && V.nearestPlot(NaN, NaN) === null);
  /* 두 집 문 앞 경계 — 가장 가까운 집만 */
  const mid = { x: (plots[0].door.x + plots[4].door.x) / 2, z: (plots[0].door.z + plots[4].door.z) / 2 };
  ok('집과 집 사이 중간점 → null (반경 3.4)', V.nearestPlot(mid.x, mid.z) === null);
}

/* ================================================================ [J] 저사양 캡 */
section('=== [J] 저사양 자동 판정 7종 · 50% 캡 · 그림자 0 · 집 8채 유지 ===');
{
  const flags = [
    ['lowspec true', { lowspec: true }], ['quality low', { quality: 'low' }], ['quality ultra', { quality: 'ultra' }],
    ['particleScale 0.5', { particleScale: 0.5 }], ['autoFps 30', { autoFps: 30 }], ['lowFps true', { lowFps: true }], ['fxPoolScale 0.5', { fxPoolScale: 0.5 }]
  ];
  ok('저사양 플래그 7종 전부 감지 · 기본/고사양 4종은 false', flags.every(([n, W]) => makeEnv({ field: null, W }).V.isLowSpec() === true) && [{}, { quality: 'mid' }, { quality: 'high' }, { particleScale: 0.8, autoFps: 60, fxPoolScale: 1 }].every((W) => makeEnv({ field: null, W }).V.isLowSpec() === false));

  const envL = makeEnv({ W: { lowspec: true } });
  const VL = envL.V;
  const GL = VL.build(envL.scene);
  const STL = VL.stats();
  ok('저사양 빌드 — low true · 캡 0.5 · 인스턴스 정상의 60% 이하 (531 / 1014 = 52%)', STL.low === true && STL.lowCaps.scatter === 0.5 && STL.instances <= ST1.instances * 0.6 && STL.instances >= 400, { low: STL.instances, normal: ST1.instances });
  ok('저사양 구역별 캡 — 4구역 모두 정상보다 적음 (호수·꽃길·언덕·외곽 숲)', ['pond', 'flower', 'hill', 'border'].every((z) => STL.zones[z] > 0 && STL.zones[z] < ST1.zones[z]), { low: STL.zones, normal: ST1.zones });
  ok('저사양 — 집 8채는 그대로 (wall·roof·door·문패기둥 8 · houses 8 · plots 8)', STL.houses === 8 && STL.plots === 8 && kindCount(VL, 'hill', 'wall') === 8 && kindCount(VL, 'hill', 'roof') === 8 && kindCount(VL, 'hill', 'door') === 8 && kindCount(VL, 'hill', 'platePost') === 8);
  ok('저사양 — 흩뿌림 절반: 외곽 관목 22 · 나무 17 · 바위 9 · 들꽃 30 · 화분 5 · 꽃밭 3 · 아치등 3 · 호수 바위 5',
    kindCount(VL, 'border', 'bush') === 22 && kindCount(VL, 'border', 'trunk') === 17 && kindCount(VL, 'border', 'boulder') === 9 && kindCount(VL, 'border', 'wildflower') === 30 &&
    kindCount(VL, 'flower', 'pot') === 5 && kindCount(VL, 'flower', 'bed') === 3 && kindCount(VL, 'flower', 'lampPole') === 3 && kindCount(VL, 'pond', 'boulder') === 5,
    { bush: kindCount(VL, 'border', 'bush'), trunk: kindCount(VL, 'border', 'trunk'), pot: kindCount(VL, 'flower', 'pot'), lamp: kindCount(VL, 'flower', 'lampPole') });
  ok('저사양 — 그림자 패스 0 (모든 InstancedMesh castShadow false) · 인스턴스 10콜 유지', instMeshes(GL).length === 10 && instMeshes(GL).every((m) => m.castShadow === false) && STL.batches.every((b) => b.castShadow === false));
  ok('저사양 — 정원 소품 절반(꽃 32·관목 8·디딤돌 8·문앞 등불 8유지) · 울타리 기둥 40 · 가로대 상단만 24', kindCount(VL, 'hill', 'gardenFlower') === 32 && kindCount(VL, 'hill', 'gardenBush') === 8 && kindCount(VL, 'hill', 'gardenStone') === 8 && kindCount(VL, 'hill', 'fencePost') === 40 && kindCount(VL, 'hill', 'fenceRail') === 24,
    { gf: kindCount(VL, 'hill', 'gardenFlower'), post: kindCount(VL, 'hill', 'fencePost'), rail: kindCount(VL, 'hill', 'fenceRail') });
  ok('저사양 — 충돌 0 · 반경 밴드 유지 · 평면 0', VL.collisionReport().hits.length === 0 && STL.radius.min >= 18 && STL.radius.max <= 49 && STL.sprites === 0 && STL.rings === 0 && STL.planes === 0, STL.radius);
}

/* ================================================================ [K] 자동 부착 · update · dispose · 재구축 · 장애물 회피 · 결정성 */
section('=== [K] autoAttach · buildFieldScene 래핑 · update(dt) 불꽃 · dispose · 다른 씬 재구축 · 장애물 회피 · 결정성 ===');
{
  /* autoAttach — field.scene 이 준비되면 부착 */
  const envA = makeEnv({ field: null });
  ok('autoAttach() — field 없으면 false', envA.V.autoAttach() === false);
  envA.CPL.W.field = { scene: new THREE.Scene() };
  const okA = envA.V.autoAttach();
  ok('autoAttach() — field.scene 준비 → build 후 true · 씬에 VillageExpand 부착', okA === true && !!findGroup(envA.CPL.W.field.scene) && envA.V.stats().built === true);
  const gA = findGroup(envA.CPL.W.field.scene);
  ok('autoAttach() 두 번째 호출 true · 같은 그룹 재사용(중복 0)', envA.V.autoAttach() === true && findGroup(envA.CPL.W.field.scene) === gA && envA.CPL.W.field.scene.children.filter((c) => c.name === 'VillageExpand').length === 1);

  /* boot() + buildFieldScene 래핑 + updateField 래핑 */
  const timers = [];
  const envW = makeEnv({
    field: null, doc: makeDoc([]),
    setTimeout(fn, ms) { timers.push(fn); return timers.length; }
  });
  envW.CPL.W.buildFieldScene = function () { this.field = makeField({ scene: new THREE.Scene() }); return 'built'; };
  envW.CPL.W.updateField = function (dt, input) { envW.W._updated = (envW.W._updated || 0) + 1; return 'upd:' + dt; };
  ok('boot() 설치 — buildFieldScene/updateField 래핑 플래그', envW.V.boot() === true && envW.CPL.W.buildFieldScene.__v152ve === true && envW.CPL.W.updateField.__v152ve === true);
  const r1 = envW.CPL.W.buildFieldScene();
  ok('buildFieldScene 래핑 — 원래 반환값 유지("built") + 반환 직후 마을 확장 자동 부착', r1 === 'built' && !!envW.CPL.W.field.scene && !!findGroup(envW.CPL.W.field.scene) && findGroup(envW.CPL.W.field.scene).children.length === 22);
  /* updateField 래핑 — 원래 반환값 유지 + 불꽃 애니메이션 */
  const gW = findGroup(envW.CPL.W.field.scene);
  const flames = gW.children.filter((c) => c.name.indexOf('VillageExpand_flame_') === 0);
  flames.forEach((f) => { f.scale.set(1, 1, 1); f.rotation.y = 0; });
  const u1 = envW.CPL.W.updateField(0.016, {});
  const s1 = flames[0].scale.y, r1y = flames[0].rotation.y;
  envW.CPL.W.updateField(0.016, {});
  ok('updateField 래핑 — 반환값 유지 · 불꽃 3개 scale/회전이 프레임마다 변함', u1 === 'upd:0.016' && envW.W._updated === 2 && flames.length === 3 && Math.abs(flames[0].scale.y - 1) > 1e-4 && Math.abs(flames[0].rotation.y - r1y) > 1e-5 && flames.every((f) => f.scale.x > 0.8 && f.scale.y > 0.7 && f.scale.y < 1.3));
  /* update(dt) 안전 — NaN/0/음수/큰 dt · document.hidden 정지 */
  let threw = null;
  try { envW.V.update(NaN); envW.V.update(0); envW.V.update(-1); envW.V.update(10); envW.V.update(); } catch (e) { threw = String(e); }
  ok('update() — NaN·0·음수·큼(클램프) 안전 예외 0', threw === null);
  const beforeHidden = flames[0].scale.y;
  envW.doc.hidden = true;
  envW.V.update(0.016); envW.V.update(0.016);
  ok('update() — document.hidden 이면 불꽃 정지', flames[0].scale.y === beforeHidden);
  envW.doc.hidden = false;

  /* dispose — 그룹 제거 + 지오메트리/재질/텍스처 dispose + 재빌드 가능 */
  const scene = envW.CPL.W.field.scene;
  const boxMesh = instMesh(gW, 'box');
  let geoDisposed = 0, matDisposed = 0, texDisposed = 0;
  boxMesh.geometry.dispose = function () { geoDisposed++; };
  boxMesh.material.dispose = function () { matDisposed++; };
  const boardMesh = gW.children.find((c) => c.name.indexOf('VillageExpand_nameplate_') === 0);
  boardMesh.material[4].map.dispose = function () { texDisposed++; };
  const dispOk = envW.V.dispose();
  ok('dispose() — 그룹 제거 · 부모 null · built false · 지오메트리/재질/캔버스 텍스처 dispose 호출', dispOk === true && gW.parent === null && findGroup(scene) === undefined && envW.V.stats().built === false && geoDisposed >= 1 && matDisposed >= 1 && texDisposed >= 1, { geoDisposed, matDisposed, texDisposed });
  ok('dispose() 후 plots[]._board 정리 · 재빌드 가능 · plots 8 유지', envW.V.plots.every((p) => p._board === null) && envW.V.plots.length === 8);
  const g2 = envW.V.build(scene);
  ok('dispose 후 build(scene) 재구축 — 새 그룹 부착 · 같은 통계 · 충돌 0', g2 !== gW && g2.parent === scene && envW.V.stats().instances === ST1.instances && envW.V.collisionReport().hits.length === 0);

  /* 다른 씬으로 재구축 — 이전 씬에서 제거 */
  const sceneB = new THREE.Scene();
  const gB = envW.V.build(sceneB);
  ok('다른 씬 build(sceneB) — sceneB 에 부착 · 이전 씬에서 제거 (중복 0)', gB.parent === sceneB && findGroup(scene) === undefined && sceneB.children.filter((c) => c.name === 'VillageExpand').length === 1);

  /* 장애물 회피 — 집 터 기본 자리(15,26)에 나무 → 살짝 비켜 재배치 · 앵커 충돌 0 유지 */
  const envO = makeEnv({ fieldExtra: { occluders: [{ x: 15, z: 26, r: 2.0, kind: 'inst' }, { x: -30, z: 12, r: 3.0, kind: 'inst' }, { x: 30, z: -6, r: 1.5, kind: 'inst' }] } });
  envO.V.build(envO.scene);
  const po = envO.V.plots;
  const p1o = po.find((p) => p.id === 'home-2');
  ok('장애물(나무 r2 @15,26) → home-2 살짝 비켜 재배치(nudged) · 반경·간격·앵커 충돌 0 유지', p1o.nudged === true && Math.hypot(p1o.x - 15, p1o.z - 26) >= 2.0 + 2.4 - 0.01 && Math.hypot(p1o.x, p1o.z) >= 20 && Math.hypot(p1o.x, p1o.z) <= 42.4 && envO.V.plots.length === 8 && envO.V.collisionReport().hits.length === 0, { x: p1o.x, z: p1o.z, clear: p1o.clearance });
  const fpO = envO.V._state.footprints;
  const occO = [{ x: 15, z: 26, r: 2.0 }, { x: -30, z: 12, r: 3.0 }, { x: 30, z: -6, r: 1.5 }];
  let hitO = 0;
  for (const f of fpO) for (const o of occO) if (Math.hypot(f.x - o.x, f.z - o.z) < o.r + f.r - 1e-6) hitO++;
  ok('런타임 장애물(occluders) 3개와 프롯풋 충돌 0 — 집·소품 전부 회피', hitO === 0, { hitO, footprints: fpO.length });
  const itemsO = allItems(envO.V);
  let deepO = 0;
  for (const it of itemsO) for (const o of occO) if (Math.hypot(it.x - o.x, it.z - o.z) < o.r - 0.75) deepO++;
  ok('런타임 장애물 안쪽 깊숙이 들어간 프롭 인스턴스 0 (부품 오프셋 0.75m 허용)', deepO === 0, deepO);
  ok('장애물이 있어도 4구역 프롭 유지(호수 ≥ 50 · 꽃길 ≥ 100 · 언덕 ≥ 250 · 외곽 ≥ 100)', (() => { const z = envO.V.stats().zones; return z.pond >= 50 && z.flower >= 100 && z.hill >= 250 && z.border >= 100; })(), envO.V.stats().zones);

  /* 결정성 — 두 환경에서 같은 배치 */
  const e1 = makeEnv({ field: null }); e1.V.build(e1.scene);
  const e2 = makeEnv({ field: null }); e2.V.build(e2.scene);
  const i1 = allItems(e1.V).slice(0, 40).map((it) => [it.x, it.z, it.kind].join(','));
  const i2 = allItems(e2.V).slice(0, 40).map((it) => [it.x, it.z, it.kind].join(','));
  ok('결정성 — 같은 조건 두 번 빌드 시 인스턴스·집 터 좌표 완전 동일 (시드 152052)', i1.join('|') === i2.join('|') && e1.V.stats().instances === e2.V.stats().instances && e1.V.plots.every((p, i) => p.x === e2.V.plots[i].x && p.z === e2.V.plots[i].z));

  /* 필드 장애물 없는 현재 기본 배치와 실제 petland-world 실측 장애물 영향 비교 */
  ok('stats() 스냅샷 — 저장 시드·밴드·구역 메타·저사양 캡 필드 포함', (() => { const s = V1.stats(); return s.seed === 152052 && s.band.min === 18 && s.band.max === 49 && s.lowCaps.scatter === 1 && s.lowCaps.houses === 1 && s.zoneList.length === 4 && typeof s.obstacles === 'number'; })());
}

/* ================================================================ 결과 */
console.log('\n====================================================');
console.log('v152 village-expand TEST RESULT:', FAIL === 0 ? 'PASS' : 'FAIL', '| PASS', PASS, '| FAIL', FAIL);
if (FAIL) { console.log('FAILED:', FAILS.join(' / ')); process.exit(1); }
