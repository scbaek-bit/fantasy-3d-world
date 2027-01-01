/* v153 병렬 8 — WorldHub ↔ KayKit 3D 테마 월드 실제 스포너 (window.KayKitWorlds) 검증 (#67422 · #67426)
   실행: node tests/v153-kaykit-worlds.test.js   (Node 전용 · 브라우저 0 · 네트워크 0)

   [0] 문법 — node --check · 금지 지오메트리 생성 0 · 저장 코드 0 · 헤더 표기
   [1] 정적 지형 — CAMP_DEFS 15앵커(petland-wild-v93.js) 1:1 · 야생 펫 17곳(petland-data.js) 1:1 ·
       필드 흙길 8개(curvePath) · 외곽 흙길 스트립 8개(strip) · 랜드마크(blocked) 일치
   [2] 순수 배치 — 3테마 × 24/12캡 · 링 24~44 · 안전지대 20 · 15앵커/흙길/랜드마크/야생펫/끼리 겹침 0 ·
       역할 구성(나무·바위·덤불 / 성·풍차·시장·가로등 / 빌딩·도로·차·가로등) · 결정성 · 동적 장애물 회피 · 퍼즈 30회
   [3] 4테마 전환 — plaza→forest→medieval→city→plaza→forest · 이전 그룹 완전 제거 · 같은 테마 재사용 ·
       cpl:world 이벤트 종단 · arcade/aqua 무시
   [4] 저사양 12캡 — CPL_LOWSPEC low/ultra · data-cpl-lowspec · W.particleScale · setLowSpec · setCap
   [5] 메모리 — 공유 원본 dispose 0 · 클론 geometry/material 공유 · 비공유 disposeTree(MobilePerf·폴백) ·
       Fd.solids 등록/제거 · 12연속 전환 누수 0 · 링/라인/스프라이트 0
   [6] 미로드/예외 0 — KayKitCatalog/GLTFLoader/scene 없음 · loadCatalog 실패 · loadTheme 실패 · 빈 모델 ·
       부분 누락 · 보조 모델 실패 · 경합(superseded) · boot/hook 안전
   [7] SAVE_KEY/SAVE_VERSION 불변 · localStorage 호출 0
   [8] 공개 API 계약 · PLANS/SIZES 정합 · 새 THREE 는 Group 뿐
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MODULE_PATH = path.join(ROOT, 'js/petland-v153-kaykit-worlds.js');
const MODULE_SRC = fs.readFileSync(MODULE_PATH, 'utf8');
const WILD_SRC = fs.readFileSync(path.join(ROOT, 'js/petland-wild-v93.js'), 'utf8');
const WORLD_SRC = fs.readFileSync(path.join(ROOT, 'js/petland-world.js'), 'utf8');
const DATA_SRC = fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8');
const CATALOG_PATH = path.join(ROOT, 'assets/models/kaykit/catalog.json');
const REAL_CATALOG = fs.existsSync(CATALOG_PATH) ? JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8')) : null;

let PASS = 0, FAIL = 0, CHECKS = 0;
const FAILS = [];
function ok(name, cond, detail) {
  CHECKS++;
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function approx(a, b, eps) { return Math.abs(a - b) <= (eps == null ? 1e-6 : eps); }
function tick(ms) { return new Promise(function (r) { setTimeout(r, ms == null ? 1 : ms); }); }
function settle() { return tick(2); }

/* ================================================================ 가짜 THREE · KayKitCatalog · scene */
function makeThree() {
  let uid = 0;
  function vec(v) {
    return { x: v || 0, y: v || 0, z: v || 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; }, setScalar(s) { this.x = s; this.y = s; this.z = s; } };
  }
  class FakeNode {
    constructor(type) {
      this.type = type || 'Object3D'; this.isObject3D = true; this.children = []; this.parent = null;
      this.position = vec(0); this.rotation = { x: 0, y: 0, z: 0 }; this.scale = vec(1);
      this.userData = {}; this.visible = true; this.name = ''; this._uid = ++uid;
    }
    add(c) { if (!c) return this; if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); return this; }
    remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); if (c) c.parent = null; return this; }
    traverse(fn) { fn(this); for (const c of this.children.slice()) c.traverse(fn); }
    copyBase(n) {
      const c = new this.constructor(); c.name = n.name; c.visible = n.visible;
      c.userData = Object.assign({}, n.userData || {});
      c.position.set(n.position.x, n.position.y, n.position.z);
      c.rotation.x = n.rotation.x; c.rotation.y = n.rotation.y; c.rotation.z = n.rotation.z;
      c.scale.set(n.scale.x, n.scale.y, n.scale.z);
      return c;
    }
    clone(recursive) {
      const c = this.copyBase(this);
      if (recursive !== false) for (const ch of this.children) c.add(ch.clone(true));
      return c;
    }
  }
  class FakeGroup extends FakeNode { constructor() { super('Group'); } }
  class FakeMesh extends FakeNode {
    constructor(geometry, material) {
      super('Mesh'); this.isMesh = true; this.geometry = geometry; this.material = material;
      this.castShadow = false; this.receiveShadow = false;
    }
    clone(recursive) {
      const m = new FakeMesh(this.geometry, this.material);
      m.name = this.name; m.visible = this.visible; m.userData = Object.assign({}, this.userData || {});
      m.position.set(this.position.x, this.position.y, this.position.z);
      m.rotation.y = this.rotation.y; m.scale.set(this.scale.x, this.scale.y, this.scale.z);
      if (recursive !== false) for (const ch of this.children) m.add(ch.clone(true));
      return m;
    }
  }
  const T = { Group: FakeGroup, Object3D: FakeNode, Mesh: FakeMesh };
  T.GLTFLoader = function GLTFLoader() {};
  return { THREE: T, FakeGroup, FakeMesh, FakeNode };
}

function makeGltfModel(pack, id, size, FakeGroup, FakeMesh) {
  const tex = { isTexture: true, name: 'tex:' + pack + '/' + id, disposed: 0, userData: {}, dispose() { this.disposed++; } };
  const mat = { isMeshStandardMaterial: true, name: 'mat:' + pack + '/' + id, map: tex, disposed: 0, userData: {}, dispose() { this.disposed++; } };
  const geo = { isBufferGeometry: true, name: 'geo:' + pack + '/' + id, disposed: 0, userData: {}, dispose() { this.disposed++; } };
  const root = new FakeGroup(); root.name = 'scene:' + pack + '/' + id;
  const mesh = new FakeMesh(geo, mat); mesh.name = 'mesh:' + id; root.add(mesh);
  return { gltf: { scene: root, animations: [], userData: { pack: pack, id: id } }, res: { geo: geo, mat: mat, tex: tex }, size: size };
}

/* 모듈의 PLANS/SIZES 를 먼저 읽어 가짜 카탈로그의 featured 를 구성한다 */
function baseExports() {
  const sb = { console: console }; sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  new vm.Script(MODULE_SRC, { filename: 'petland-v153-kaykit-worlds.js' }).runInContext(sb);
  return sb.KayKitWorlds;
}

function makeFakeCatalog(K, opts) {
  opts = opts || {};
  const F = opts.FakeGroup || makeThree().FakeGroup;
  if (!opts.FakeMesh) { const _t = makeThree(); opts.FakeMesh = _t.FakeMesh; }
  const entries = {};                      /* key → {key, pack, id, size, gltf, res} */
  const calls = { loadTheme: [], loadModel: [], loadCatalog: 0 };
  const state = { ready: opts.ready !== false };
  let gltfCount = 0;

  function featuredOf(pack) {
    const out = [];
    const plan = K.PLANS[pack] || [];
    for (let i = 0; i < plan.length; i++) {
      const e = K.normalizeEntry(pack, plan[i], i);
      if (e.pack !== pack) continue;
      if (out.indexOf(e.id) < 0) out.push(e.id);
    }
    if (opts.extraFeatured && opts.extraFeatured[pack]) {
      for (const id of opts.extraFeatured[pack]) if (out.indexOf(id) < 0) out.push(id);
    }
    return out;
  }
  function entry(pack, id) {
    const key = pack + '/' + String(id).toLowerCase();
    if (entries[key]) return entries[key];
    if (opts.missingIds && opts.missingIds.indexOf(id) >= 0) return null;
    const m = makeGltfModel(pack, id, K.SIZES[id] || [1, 1, 1], F, opts.FakeMesh);
    gltfCount++;
    entries[key] = { key: key, pack: pack, id: id, size: K.SIZES[id] || [1, 1, 1], gltf: m.gltf, res: m.res };
    return entries[key];
  }
  function buildTheme(theme) {
    const pack = theme;
    if (opts.emptyTheme === theme) return { theme: theme, pack: pack, models: [], failed: [] };
    const ids = featuredOf(pack);
    const models = [];
    for (const id of ids) {
      const e = entry(pack, id);
      if (!e) continue;
      const gltf = (opts.nullGltfIds && opts.nullGltfIds.indexOf(id) >= 0) ? null : e.gltf;
      models.push({ key: e.key, pack: pack, id: e.id, name: e.id, size: e.size, gltf: gltf });
    }
    return { theme: theme, requested: theme, fallback: false, label: theme, emoji: '', block: 'world-' + theme, pack: pack, models: models, failed: [] };
  }
  const KC = {
    _entries: entries, _calls: calls, _state: state, _gltfCount: function () { return gltfCount; },
    isReady() { return state.ready; },
    loadCatalog() {
      calls.loadCatalog++;
      if (opts.loadCatalogRejects) return Promise.reject(new Error('catalog fetch failed'));
      if (opts.loadCatalogDelay) return new Promise(function (res) { setTimeout(function () { state.ready = true; res({}); }, opts.loadCatalogDelay); });
      state.ready = true; return Promise.resolve({});
    },
    loadTheme(theme) {
      calls.loadTheme.push(theme);
      if (opts.loadThemeRejects) return Promise.reject(new Error('network down: ' + theme));
      if (opts.themeDelay && opts.themeDelay[theme]) {
        return new Promise(function (res) { setTimeout(function () { res(buildTheme(theme)); }, opts.themeDelay[theme]); });
      }
      return Promise.resolve(buildTheme(theme));
    },
    loadModel(pack, id) {
      calls.loadModel.push(pack + '/' + id);
      if (opts.extraRejects) return Promise.reject(new Error('extra fail ' + pack + '/' + id));
      const e = entry(pack, id);
      if (!e) return Promise.reject(new Error('unknown model ' + pack + '/' + id));
      return Promise.resolve(e.gltf);
    }
  };
  return KC;
}

function makeMobilePerf() {
  const marked = new Set();
  const calls = { markShared: 0, disposeTree: 0 };
  const last = { nodes: 0, geometries: 0, materials: 0, textures: 0, skipped: 0, errors: 0, skipShared: null };
  const MP = {
    _marked: marked, _calls: calls, _last: last,
    markShared(r) { calls.markShared++; marked.add(r); return r; },
    isShared(r) { return marked.has(r); },
    disposeTree(obj, o) {
      calls.disposeTree++;
      last.skipShared = !!(o && o.skipShared);
      const out = { nodes: 0, geometries: 0, materials: 0, textures: 0, skipped: 0, errors: 0 };
      const visit = function (n) {
        if (!n) return; out.nodes++;
        if (n.geometry) { if (o && o.skipShared && marked.has(n.geometry)) out.skipped++; else { n.geometry.dispose(); out.geometries++; } }
        const ms = Array.isArray(n.material) ? n.material : (n.material ? [n.material] : []);
        for (const m of ms) {
          if (o && o.skipShared && marked.has(m)) { out.skipped++; }
          else {
            if (m.map) { if (o && o.skipShared && marked.has(m.map)) out.skipped++; else { m.map.dispose(); out.textures++; } }
            m.dispose(); out.materials++;
          }
        }
        if (n.children) for (const c of n.children) visit(c);
      };
      visit(obj);
      last.nodes = out.nodes; last.geometries = out.geometries; last.materials = out.materials; last.textures = out.textures; last.skipped = out.skipped;
      return out;
    }
  };
  return MP;
}

/* vm 샌드박스 — 브라우저 window 흉내 */
function makeSandbox(opts) {
  opts = opts || {};
  const listeners = {};
  const storageCalls = { get: 0, set: 0 };
  const sb = { console: console, setTimeout: setTimeout, clearTimeout: clearTimeout };
  sb.window = sb; sb.globalThis = sb;
  const D = {};
  if (opts.save !== false) { D.SAVE_KEY = 'cube-pet-land-v24-save'; D.SAVE_VERSION = 24; }
  sb.CPL = D;
  if (opts.cplLowspec !== undefined) sb.CPL_LOWSPEC = opts.cplLowspec;
  const threePack = opts.three === undefined ? makeThree() : opts.three;
  if (threePack) sb.THREE = threePack.THREE || threePack;
  if (opts.catalog !== undefined) sb.KayKitCatalog = opts.catalog;
  if (opts.mobilePerf) sb.MobilePerf = opts.mobilePerf;
  if (opts.addEvent !== false) sb.addEventListener = function (type, fn) { (listeners[type] = listeners[type] || []).push(fn); };
  sb.dispatchEvent = function (ev) { (listeners[ev.type] || []).slice().forEach(function (fn) { fn(ev); }); };
  if (opts.document) sb.document = opts.document;
  if (opts.localStorage) sb.localStorage = opts.localStorage;
  if (opts.W !== undefined) D.W = opts.W;
  if (opts.game !== undefined) D.game = opts.game;
  vm.createContext(sb);
  new vm.Script(MODULE_SRC, { filename: 'petland-v153-kaykit-worlds.js' }).runInContext(sb);
  return { sb: sb, D: D, K: sb.KayKitWorlds, listeners: listeners, storageCalls: storageCalls, FakeGroup: threePack && threePack.FakeGroup };
}

function makeField(scene) {
  return { field: { scene: scene, solids: [], occluders: [], v58Props: [] } };
}

(async function main() {
  const K0 = baseExports();

  /* ================================================================ [0] 문법 */
  console.log('\n[0] 문법 · 금지 생성자 · 저장 코드 0');
  {
    const c1 = spawnSync(process.execPath, ['--check', MODULE_PATH], { encoding: 'utf8' });
    ok('node --check 모듈 (exit 0)', c1.status === 0, c1.stderr);
    const c2 = spawnSync(process.execPath, ['--check', __filename], { encoding: 'utf8' });
    ok('node --check 테스트 (exit 0)', c2.status === 0, c2.stderr);
    let parseErr = null;
    try { new vm.Script(MODULE_SRC, { filename: 'petland-v153-kaykit-worlds.js' }); } catch (e) { parseErr = e; }
    ok('vm.Script 파싱 오류 0', parseErr === null, parseErr && parseErr.message);
    const forbidden = /(RingGeometry|CircleGeometry|TorusGeometry|SpriteMaterial|LineBasicMaterial|LineDashedMaterial|PointsMaterial|LineLoop|new\s+THREE\.(Sprite|Line|LineSegments|Points)\b)/.exec(MODULE_SRC);
    ok('금지: 링/라인/스프라이트/포인트 생성자 0', forbidden === null, forbidden && forbidden[0]);
    ok('금지: document.createElement / canvas 0', !/createElement\s*\(\s*['"]canvas/.test(MODULE_SRC) && !/document\.createElement/.test(MODULE_SRC));
    ok('저장 코드 0 — SAVE_KEY/SAVE_VERSION/localStorage/sessionStorage 미사용',
      !/SAVE_KEY|SAVE_VERSION|localStorage|sessionStorage/.test(MODULE_SRC));
    ok('헤더에 #67422 · #67426 · CC0 · 4테마 표기',
      /67422/.test(MODULE_SRC) && /67426/.test(MODULE_SRC) && /CC0/.test(MODULE_SRC) && /'forest'/.test(MODULE_SRC) && /'medieval'/.test(MODULE_SRC) && /'city'/.test(MODULE_SRC) && /'plaza'/.test(MODULE_SRC));
    ok('new THREE.X 는 Group 뿐', (function () {
      const m = MODULE_SRC.match(/new\s+THREE\.(\w+)/g) || [];
      return m.length > 0 && m.every(function (x) { return /^new\s+THREE\.Group$/.test(x); });
    })(), MODULE_SRC.match(/new\s+THREE\.(\w+)/g));
  }

  /* ================================================================ [1] 정적 지형 데이터 */
  console.log('\n[1] 정적 지형 — CAMP_DEFS 15 · 야생펫 17 · 흙길 · 랜드마크 1:1');
  {
    ok('CAMP_ANCHORS 15개', K0.CAMP_ANCHORS.length === 15, K0.CAMP_ANCHORS.length);
    const block = WILD_SRC.match(/const CAMP_DEFS = \[([\s\S]*?)\];/);
    const parsed = [];
    if (block) {
      const re = /\{\s*x:\s*(-?[\d.]+)\s*,\s*z:\s*(-?[\d.]+)/g; let m;
      while ((m = re.exec(block[1]))) parsed.push([+m[1], +m[2]]);
    }
    ok('petland-wild-v93.js CAMP_DEFS 파싱 15개', parsed.length === 15, parsed.length);
    let campMismatch = 0;
    for (let i = 0; i < Math.min(parsed.length, 15); i++) {
      if (!approx(parsed[i][0], K0.CAMP_ANCHORS[i][0], 1e-9) || !approx(parsed[i][1], K0.CAMP_ANCHORS[i][1], 1e-9)) campMismatch++;
    }
    ok('CAMP_ANCHORS = CAMP_DEFS 1:1 (좌표 불일치 0)', campMismatch === 0, campMismatch);

    const wild = [];
    { const re = /acquire:\s*\{\s*type:\s*'wild',\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+)/g; let m; while ((m = re.exec(DATA_SRC))) wild.push([+m[1], +m[2]]); }
    ok('petland-data.js 야생 펫 파싱 17곳', wild.length === 17, wild.length);
    let wildMiss = 0;
    for (const w of wild) {
      const hit = K0.WILD_PET_SPOTS.some(function (q) { return approx(q[0], w[0], 1e-9) && approx(q[1], w[1], 1e-9); });
      if (!hit) wildMiss++;
    }
    ok('WILD_PET_SPOTS = petland-data.js 야생 17곳 (누락 0)', wildMiss === 0 && K0.WILD_PET_SPOTS.length === 17, { wildMiss: wildMiss, n: K0.WILD_PET_SPOTS.length });

    /* 필드 흙길 curvePath 8개 */
    const curves = [];
    { const re = /curvePath\((\[\[[\s\S]*?\]\]),\s*([\d.]+)\)/g; let m; while ((m = re.exec(WORLD_SRC))) curves.push({ pts: JSON.parse(m[1].replace(/\s+/g, '')), w: +m[2] }); }
    ok('petland-world.js curvePath 파싱 8개', curves.length === 8, curves.length);
    let curveMiss = 0;
    for (const c of curves) {
      if (c.pts.length < 2) { curveMiss++; continue; }
      const a = c.pts[0], b = c.pts[c.pts.length - 1];
      const hit = K0.PATH_DEFS.some(function (p) {
        const p0 = p.pts[0], p1 = p.pts[p.pts.length - 1];
        return p.pts.length === c.pts.length && approx(p.w, c.w, 1e-9) &&
          ((approx(p0[0], a[0], 1e-9) && approx(p0[1], a[1], 1e-9) && approx(p1[0], b[0], 1e-9) && approx(p1[1], b[1], 1e-9)) ||
           (approx(p0[0], b[0], 1e-9) && approx(p0[1], b[1], 1e-9) && approx(p1[0], a[0], 1e-9) && approx(p1[1], a[1], 1e-9)));
      });
      if (!hit) curveMiss++;
    }
    ok('PATH_DEFS ← 필드 curvePath 8개 전부 반영 (누락 0)', curveMiss === 0, curveMiss);

    /* 외곽 흙길 strip 8개 */
    const strips = [];
    { const re = /strip\((-?[\d.]+),\s*(-?[\d.]+),\s*(-?[\d.]+),\s*(-?[\d.]+),\s*([\d.]+)\)/g; let m; while ((m = re.exec(WILD_SRC))) strips.push([+m[1], +m[2], +m[3], +m[4], +m[5]]); }
    ok('petland-wild-v93.js strip 파싱 8개', strips.length === 8, strips.length);
    let stripMiss = 0;
    for (const s of strips) {
      const hit = K0.PATH_DEFS.some(function (p) {
        if (p.pts.length !== 2) return false;
        const a = p.pts[0], b = p.pts[1];
        return approx(p.w, s[4], 1e-9) && ((approx(a[0], s[0], 1e-9) && approx(a[1], s[1], 1e-9) && approx(b[0], s[2], 1e-9) && approx(b[1], s[3], 1e-9)) ||
          (approx(a[0], s[2], 1e-9) && approx(a[1], s[3], 1e-9) && approx(b[0], s[0], 1e-9) && approx(b[1], s[1], 1e-9)));
      });
      if (!hit) stripMiss++;
    }
    ok('PATH_DEFS ← 외곽 흙길 strip 8개 전부 반영 (누락 0)', stripMiss === 0, stripMiss);
    ok('성채 시야 회랑(0,-18→0,-46) 경로 제외 포함', K0.PATH_DEFS.some(function (p) { return p.name === 'citadel-corridor' && p.w === 9.0; }));
    ok('SEGMENTS 가 PATH_DEFS 모든 구간을 덮음', (function () {
      const need = K0.PATH_DEFS.reduce(function (n, p) { return n + p.pts.length - 1; }, 0);
      return K0.SEGMENTS.length === need && need >= 17;
    })(), { seg: K0.SEGMENTS.length });

    const lm = function (name) { return K0.LANDMARKS.filter(function (l) { return l.name === name; })[0]; };
    ok('랜드마크 pond(-30,24, r 7.8 = POND.r 6.2 + 1.6)', lm('pond') && lm('pond').x === -30 && lm('pond').z === 24 && lm('pond').r === 7.8, lm('pond'));
    ok('랜드마크 cafe(-16,-6.5, r 5.4)', lm('cafe') && lm('cafe').x === -16 && lm('cafe').z === -6.5 && lm('cafe').r === 5.4, lm('cafe'));
    ok('랜드마크 arena(22.5,7.8, r 8.8) · dungeon(44,-22, r 6.8) · ruins(34,32, r 7.8)',
      lm('arena').r === 8.8 && lm('dungeon').x === 44 && lm('dungeon').z === -22 && lm('dungeon').r === 6.8 && lm('ruins').x === 34 && lm('ruins').r === 7.8,
      [lm('arena'), lm('dungeon'), lm('ruins')]);
    ok('field blocked() 소스에 22.5,7.8 r 8.8 · DUNGEON 6.8 · RUINS 7.8 가 실제로 존재',
      /Math\.hypot\(x - 22\.5, z - 7\.8\) < 8\.8/.test(WORLD_SRC) && /Fd\.DUNGEON\.x, z - Fd\.DUNGEON\.z\) < 6\.8/.test(WORLD_SRC) && /Fd\.RUINS\.x, z - Fd\.RUINS\.z\) < 7\.8/.test(WORLD_SRC));
    ok('SAFE_R 20 = petland-wild-v93 safeR 20', K0.SAFE_R === 20 && /safeR:\s*20/.test(WILD_SRC));
    ok('RING 24~44 · MAX_NORMAL 24 · MAX_LOW 12', K0.RING.min === 24 && K0.RING.max === 44 && K0.MAX_NORMAL === 24 && K0.MAX_LOW === 12);
  }

  /* ================================================================ [2] 순수 배치 */
  console.log('\n[2] 순수 배치 — 3테마 × 24/12 캡 · 충돌 회피 · 결정성');
  {
    const baseObs = K0.buildObstacles();
    ok('정적 장애물 = 캠프 15 + 랜드마크 18 + 야생펫 17 = 50', baseObs.length === 50 &&
      baseObs.filter(function (o) { return o.kind === 'camp'; }).length === 15 && baseObs.filter(function (o) { return o.kind === 'wildpet'; }).length === 17, baseObs.length);

    const THEMES = ['forest', 'medieval', 'city'];
    for (const theme of THEMES) {
      const plan = K0.PLANS[theme];
      ok(theme + ' — 계획 ' + plan.length + '개(≥30) · 중복 모델 재사용 포함', plan.length >= 30, plan.length);
      const p24 = K0.planPositions(theme, { cap: 24, obstacles: baseObs });
      const p12 = K0.planPositions(theme, { cap: 12, obstacles: baseObs });
      ok(theme + ' — 24캡 가득 배치', p24.length === 24, p24.length);
      ok(theme + ' — 저사양 12캡 가득 배치', p12.length === 12, p12.length);
      ok(theme + ' — 12캡 = 24캡의 첫 12개와 동일(우선순위 순서)', JSON.stringify(p12) === JSON.stringify(p24.slice(0, 12)));

      let badRing = 0, badSafe = 0, badCamp = 0, badPath = 0, badLm = 0, badWild = 0, badOverlap = 0, badH = 0, badFoot = 0;
      const seenPos = {};
      let dup = 0;
      for (let i = 0; i < p24.length; i++) {
        const p = p24[i], d = Math.hypot(p.x, p.z);
        if (d < 24 - 1e-6 || d > 44 + 1e-6) badRing++;
        if (d - p.footR < 20 - 1e-6) badSafe++;
        if (!(p.height > 0) || !(p.footR > 0)) badFoot++;
        if (!(p.r >= 24 - 1e-6 && p.r <= 44 + 1e-6)) badH++;
        for (const c of K0.CAMP_ANCHORS) {
          if (Math.hypot(p.x - c[0], p.z - c[1]) < 6.0 + p.footR - 0.02) badCamp++;
        }
        for (const s of K0.SEGMENTS) {
          if (K0.distToSegment(p.x, p.z, s.x1, s.z1, s.x2, s.z2) < s.w * 0.5 + p.footR + 0.8 - 0.06) badPath++;
        }
        for (const l of K0.LANDMARKS) {
          if (Math.hypot(p.x - l.x, p.z - l.z) < l.r + p.footR - 0.06) badLm++;
        }
        for (const w of K0.WILD_PET_SPOTS) {
          if (Math.hypot(p.x - w[0], p.z - w[1]) < 2.8 + p.footR - 0.06) badWild++;
        }
        for (let j = 0; j < i; j++) {
          const q = p24[j];
          if (Math.hypot(p.x - q.x, p.z - q.z) < p.footR + q.footR + 0.36) badOverlap++;
        }
        const key = p.x + ',' + p.z;
        if (seenPos[key]) dup++; seenPos[key] = 1;
      }
      ok(theme + ' — 전부 링 24~44m 안 (이탈 0)', badRing === 0, badRing);
      ok(theme + ' — 안전지대 r 20 침범 0', badSafe === 0, badSafe);
      ok(theme + ' — 15개 캠프 앵커 여유 6.0m 침범 0', badCamp === 0, badCamp);
      ok(theme + ' — 흙길(필드 8 + 외곽 8 + 회랑) 침범 0', badPath === 0, badPath);
      ok(theme + ' — 랜드마크 18곳 침범 0', badLm === 0, badLm);
      ok(theme + ' — 야생 펫 17곳 침범 0', badWild === 0, badWild);
      ok(theme + ' — 소품끼리 겹침 0', badOverlap === 0, badOverlap);
      ok(theme + ' — 발자국·높이 양수 · 중심거리 r 기록 정합', badFoot === 0 && badH === 0 && dup === 0, { badFoot: badFoot, badH: badH, dup: dup });

      const roles = {}; p24.forEach(function (q) { roles[q.role] = (roles[q.role] || 0) + 1; });
      const ids = p24.map(function (q) { return q.id; });
      if (theme === 'forest') {
        ok('forest — 나무 ≥ 8 · 바위 ≥ 2 · 덤불 ≥ 2', (roles.tree || 0) >= 8 && (roles.rock || 0) >= 2 && (roles.bush || 0) >= 2, roles);
        ok('forest — 나무 6종 이상 혼합', ['tree_1_c_color1', 'tree_2_d_color1', 'tree_3_a_color1', 'tree_1_a_color1', 'tree_4_a_color1', 'tree_2_a_color1'].filter(function (x) { return ids.indexOf(x) >= 0; }).length >= 5, ids);
      } else if (theme === 'medieval') {
        ok('medieval — 건물 ≥ 10 · 가로등 ≥ 2 · 소품 포함', (roles.building || 0) >= 10 && (roles.lamp || 0) >= 2 && (roles.prop || 0) >= 2, roles);
        ok('medieval — 성·풍차·시장·가옥·여관·교회 모두 포함', ['building_castle_blue', 'building_windmill_blue', 'building_market_blue', 'building_tavern_blue', 'building_church_blue'].every(function (x) { return ids.indexOf(x) >= 0; }), ids);
        ok('medieval — 가로등은 city/streetlight 보조 모델', p24.filter(function (q) { return q.role === 'lamp'; }).every(function (q) { return q.id === 'streetlight' && q.pack === 'city'; }));
      } else {
        ok('city — 빌딩 ≥ 8 · 도로 ≥ 2 · 자동차 ≥ 2 · 가로등/신호등 ≥ 2', (roles.building || 0) >= 8 && (roles.road || 0) >= 2 && (roles.car || 0) >= 2 && (roles.street || 0) >= 2, roles);
        ok('city — 빌딩 6종 이상', p24.filter(function (q) { return q.role === 'building'; }).map(function (q) { return q.id; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).length >= 6, ids);
      }
      const roles12 = {}; p12.forEach(function (q) { roles12[q.role] = (roles12[q.role] || 0) + 1; });
      if (theme === 'forest') ok('forest 저사양 12 — 나무·바위·덤불 모두 포함', (roles12.tree || 0) >= 2 && (roles12.rock || 0) >= 2 && (roles12.bush || 0) >= 1, roles12);
      if (theme === 'medieval') ok('medieval 저사양 12 — 성·풍차·시장 + 가로등', ['building_castle_blue', 'building_windmill_blue', 'building_market_blue'].every(function (x) { return p12.some(function (q) { return q.id === x; }); }) && (roles12.lamp || 0) >= 1, roles12);
      if (theme === 'city') ok('city 저사양 12 — 빌딩 ≥ 4 · 도로 · 자동차 · 가로등', (roles12.building || 0) >= 4 && (roles12.road || 0) >= 1 && (roles12.car || 0) >= 1 && (roles12.street || 0) >= 1, roles12);

      ok(theme + ' — 결정적(두 번 호출 완전 동일)', JSON.stringify(K0.planPositions(theme, { cap: 24 })) === JSON.stringify(p24));

      /* 동적 장애물 회피: 첫 배치 자리에 장애물을 놓으면 그 자리를 피한다 */
      const blockedAt = K0.buildObstacles().concat([{ x: p24[0].x, z: p24[0].z, r: 0.5, kind: 'test-block' }]);
      const pb = K0.planPositions(theme, { cap: 24, obstacles: blockedAt });
      const tooClose = pb.filter(function (q) { return Math.hypot(q.x - p24[0].x, q.z - p24[0].z) < 0.5 + q.footR - 0.02; }).length;
      ok(theme + ' — 추가 장애물 자리 회피 (겹침 0 · 대체 자리로 24 유지)', tooClose === 0 && pb.length >= 23 && JSON.stringify(pb) !== JSON.stringify(p24), { tooClose: tooClose, n: pb.length });
    }

    /* 퍼즈 30회 — 무작위 장애물 구름에도 침범 0 */
    let fuzzBad = 0, fuzzChecks = 0;
    for (let round = 0; round < 30; round++) {
      const rng = K0.makeRng(9000 + round);
      const ex = [];
      const count = 6 + (round % 8);
      for (let i = 0; i < count; i++) {
        const a = rng() * Math.PI * 2, r = 24 + rng() * 20;
        ex.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, r: 1.5 + rng() * 4, kind: 'fuzz' });
      }
      const obs = K0.buildObstacles().concat(ex);
      const theme = THEMES[round % 3];
      const pl = K0.planPositions(theme, { cap: 24, obstacles: obs });
      fuzzChecks++;
      for (let i = 0; i < pl.length; i++) {
        const p = pl[i];
        for (const o of ex) if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + p.footR - 0.02) fuzzBad++;
        if (!K0.checkSpot(p.x, p.z, p.footR, K0.staticObstacles(), pl.filter(function (q) { return q.index < p.index; }), p.gap).ok) fuzzBad++;
      }
      if (pl.length < 8) fuzzBad++;
    }
    ok('퍼즈 30회 — 장애물/겹침/링 침범 0 · 최소 8개 이상 배치', fuzzBad === 0 && fuzzChecks === 30, fuzzBad);

    /* checkSpot 경계 */
    ok('checkSpot — 링 밖 거부 · 안전지대 침범 거부 · 통과 지점 허용',
      !K0.checkSpot(23.9, 0, 0.5, [], [], 1).ok && K0.checkSpot(23.9, 0, 0.5, [], [], 1).reason === 'ring' &&
      !K0.checkSpot(44.1, 0, 0.5, [], [], 1).ok && !K0.checkSpot(24.5, 0, 5, [], [], 1).ok &&
      K0.checkSpot(24.5, 0, 5, [], [], 1).reason === 'safe-zone' && K0.checkSpot(30, 10, 0.5, [], [], 1).ok,
      [K0.checkSpot(23.9, 0, 0.5, [], [], 1), K0.checkSpot(24.5, 0, 5, [], [], 1), K0.checkSpot(30, 10, 0.5, [], [], 1)]);
    ok('ringBounds — 발자국 5 → [25,44] · 발자국 0.6 → [24,44]',
      JSON.stringify(K0.ringBounds(5)) === '[25,44]' && JSON.stringify(K0.ringBounds(0.6)) === '[24,44]', [K0.ringBounds(5), K0.ringBounds(0.6)]);
    ok('footprintOf — 도로 타일은 0.85 배율 · height = size.y×scale',
      K0.footprintOf(K0.normalizeEntry('city', ['road_straight', 'road', 2.8], 0)) === 2.38 &&
      K0.heightOf(K0.normalizeEntry('city', ['building_h', 'building', 3.4], 0)) === 10.37,
      [K0.footprintOf(K0.normalizeEntry('city', ['road_straight', 'road', 2.8], 0)), K0.heightOf(K0.normalizeEntry('city', ['building_h', 'building', 3.4], 0))]);
  }

  /* ================================================================ [3] 4테마 전환 e2e */
  console.log('\n[3] 4테마 전환 — plaza→forest→medieval→city→plaza→forest · cpl:world 종단');
  {
    const tp = makeThree();
    const scene = new tp.FakeGroup(); scene.name = 'field-scene';
    const bg = new tp.FakeGroup(); bg.name = 'ground'; scene.add(bg);
    const field = { scene: scene, solids: [], occluders: [], v58Props: [] };
    const W = { field: field, buildFieldScene: function () { return 'built'; } };
    const env = { three: tp, W: W, addEvent: true };
    const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup });
    env.catalog = cat;
    const s = makeSandbox(env);
    const K = s.K;

    ok('초기 — 테마 plaza · 그룹 없음 · 전역 별칭 3개 동일', K.currentTheme() === 'plaza' && K.inspect().hasGroup === false &&
      s.sb.KayKitWorlds === s.D.KayKitWorlds && s.D.KayKitWorlds === s.D.V153KayKitWorlds);

    const rF = await K.applyTheme('forest');
    ok('forest 적용 — ok · placed 29(근경 5+외곽 24) · cap 24 · ring [24,44]', rF.ok === true && rF.theme === 'forest' && rF.placed === 29 && rF.nearPlaced === 5 && rF.outerPlaced === 24 && rF.cap === 24 && rF.lowSpec === false && rF.ring[0] === 24 && rF.ring[1] === 44, rF);
    const gF = K.getGroup();
    ok('forest 그룹 — scene 에 붙음 · 자식 29(근경 5+외곽 24) · userData.theme/kaykit-theme', !!gF && gF.parent === scene && gF.children.length === 29 && gF.userData.theme === 'forest' && gF.userData.kind === 'kaykit-theme' && gF.visible === true, gF && gF.userData);
    ok('forest — scene 자식 = 기존 1 + 테마 그룹 1', scene.children.length === 2 && scene.children.indexOf(gF) >= 0, scene.children.length);
    const expectNearF = K.planNearPositions('forest', { obstacles: K.buildObstacles() });
    const expectF = expectNearF.concat(K.planPositions('forest', { cap: 24, obstacles: K.buildObstacles() }));
    ok('forest — 배치 좌표가 순수 배치 결과(근경+외곽)와 동일', JSON.stringify(rF.positions.map(function (p) { return p.id + '@' + p.x + ',' + p.z; })) === JSON.stringify(expectF.map(function (p) { return p.id + '@' + p.x + ',' + p.z; })));
    ok('forest — loadTheme("forest") 1회 호출', JSON.stringify(cat._calls.loadTheme) === JSON.stringify(['forest']), cat._calls.loadTheme);
    ok('forest — 배치 부모 Group 위치/회전/배율 설정', gF.children[0].position.x === expectF[0].x && gF.children[0].position.z === expectF[0].z && gF.children[0].scale.x === expectF[0].scale && typeof gF.children[0].rotation.y === 'number');

    const rF2 = await K.applyTheme('forest');
    ok('forest 재요청 — reused=true · 같은 그룹 · loadTheme 추가 0', rF2.ok === true && rF2.reused === true && rF2.placed === 29 && K.getGroup() === gF && cat._calls.loadTheme.length === 1, rF2);

    const rM = await K.applyTheme('medieval');
    const gM = K.getGroup();
    ok('medieval 적용 — ok · placed 29(근경 5+외곽 24)', rM.ok === true && rM.theme === 'medieval' && rM.placed === 29, rM);
    ok('medieval — 이전 forest 그룹 완전 제거(parent null · 자식 0 · visible false · scene 에 없음)',
      gF.parent === null && gF.children.length === 0 && gF.visible === false && scene.children.indexOf(gF) < 0, { p: !!gF.parent, c: gF.children.length, v: gF.visible });
    ok('medieval — 새 그룹만 scene 에 (기존 1 + 1)', scene.children.length === 2 && scene.children.indexOf(gM) >= 0 && gM.userData.theme === 'medieval');
    ok('medieval — 캐시된 city/streetlight 보조 로드 호출', cat._calls.loadModel.indexOf('city/streetlight') >= 0, cat._calls.loadModel);
    ok('medieval — 성·풍차·시장·가로등 배치', ['building_castle_blue', 'building_windmill_blue', 'building_market_blue', 'streetlight'].every(function (id) { return rM.positions.some(function (p) { return p.id === id; }); }), rM.positions.map(function (p) { return p.id; }));
    ok('medieval — removed 1 · disposed 0(공유만) · skippedShared > 0', rM.removed === 1 && rM.disposed === 0 && rM.skippedShared > 0, { rm: rM.removed, dp: rM.disposed, sk: rM.skippedShared });

    const rC = await K.applyTheme('city');
    const gC = K.getGroup();
    ok('city 적용 — ok · placed 29(근경 5+외곽 24) · 빌딩/도로/자동차/가로등', rC.ok === true && rC.placed === 29 &&
      rC.positions.some(function (p) { return p.role === 'building'; }) && rC.positions.some(function (p) { return p.role === 'road'; }) &&
      rC.positions.some(function (p) { return p.role === 'car'; }) && rC.positions.some(function (p) { return p.role === 'street'; }), rC.roles);
    ok('city — medieval 그룹 제거 · scene 자식 2', gM.parent === null && gM.children.length === 0 && scene.children.length === 2 && scene.children.indexOf(gC) >= 0);

    const rP = await K.applyTheme('plaza');
    ok('plaza 전환 — ok · hidden · placed 0 · 그룹 0 · scene 원복', rP.ok === true && rP.hidden === true && rP.placed === 0 && K.inspect().hasGroup === false &&
      gC.parent === null && gC.children.length === 0 && scene.children.length === 1 && scene.children[0] === bg && K.currentTheme() === 'plaza', { rP: rP, n: scene.children.length });

    const rF3 = await K.applyTheme('forest');
    ok('plaza→forest 재전환 — 다시 29 · 새 그룹', rF3.ok === true && rF3.placed === 29 && K.getGroup() !== gF && K.getGroup().parent === scene && scene.children.length === 2);

    const rArc = await K.applyTheme('arcade');
    ok('필드 월드가 아닌 applyTheme("arcade") — ok:false unknown-theme · 현재 forest 유지', rArc.ok === false && rArc.reason === 'unknown-theme' && K.currentTheme() === 'forest' && K.inspect().placed === 29, rArc);

    /* cpl:world 이벤트 종단 */
    ok('bindEvents — true · 리스너 1개', K.bindEvents() === true && s.listeners['cpl:world'] && s.listeners['cpl:world'].length === 1);
    K.bindEvents(); K.bindEvents();
    ok('bindEvents 중복 호출 — 리스너 여전히 1개(중복 등록 0)', s.listeners['cpl:world'].length === 1);
    const evMed = { type: 'cpl:world', detail: { id: 'medieval', world: 'medieval', theme: 'medieval', name: '중세 왕국', emoji: '🏰', accent: '#6B4FA8', kaykitTheme: 'medieval', status: 'preview', action: 'plaza', via: 'field', mode: 'field', at: Date.now(), source: 'worldHub' } };
    s.sb.dispatchEvent(evMed);
    await settle();
    ok('cpl:world medieval 이벤트 → medieval 적용 · 29개', K.currentTheme() === 'medieval' && K.inspect().placed === 29 && K.getGroup().userData.theme === 'medieval', K.inspect().stats);
    const gBefore = K.getGroup();
    s.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'arcade', world: 'arcade', theme: 'medieval', kaykitTheme: null, status: 'ready', action: 'arcadeHub', source: 'worldHub' } });
    await settle();
    ok('cpl:world arcade 이벤트 — 무시(현재 medieval 그룹 그대로 · ignored 증가)', K.currentTheme() === 'medieval' && K.getGroup() === gBefore && K.stats.ignored >= 1, { t: K.currentTheme(), ig: K.stats.ignored });
    s.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'aqua', world: 'aqua', theme: 'medieval', kaykitTheme: null, action: 'aqua', source: 'worldHub' } });
    await settle();
    ok('cpl:world aqua 이벤트 — 무시', K.currentTheme() === 'medieval' && K.getGroup() === gBefore && K.stats.ignored >= 2);
    s.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'city', world: 'city', theme: 'city', kaykitTheme: 'city', status: 'preview', source: 'worldHub' } });
    await settle();
    ok('cpl:world city 이벤트 → city 적용 · 이전 medieval 제거', K.currentTheme() === 'city' && K.inspect().placed === 29 && K.getGroup().userData.theme === 'city' && gBefore.parent === null && gBefore.children.length === 0);
    s.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'plaza', world: 'plaza', theme: 'plaza', kaykitTheme: null, status: 'ready', source: 'worldHub' } });
    await settle();
    ok('cpl:world plaza 이벤트 → 광장 복귀 · 테마 그룹 0', K.currentTheme() === 'plaza' && K.inspect().hasGroup === false && scene.children.length === 1);
    s.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'forest', world: 'forest', theme: 'forest', kaykitTheme: 'forest', status: 'preview', source: 'worldHub' } });
    await settle();
    ok('cpl:world forest 이벤트 → forest 29개', K.currentTheme() === 'forest' && K.inspect().placed === 29);
    ok('cpl:world 이벤트 카운터 — events ≥ 6 · applies ≥ 5', K.stats.events >= 6 && K.stats.applies >= 5, { ev: K.stats.events, ap: K.stats.applies });

    /* applyFromEvent 직접 */
    const ae = await K.applyFromEvent({ world: 'medieval' });
    ok('applyFromEvent({world:"medieval"}) — ok · 29', ae.ok === true && ae.placed === 29);
    const aeBad = await K.applyFromEvent({ world: 'arcade' });
    ok('applyFromEvent({world:"arcade"}) — ignored · not-field-world', aeBad.ok === false && aeBad.ignored === true && aeBad.reason === 'not-field-world');
    const aeNull = await K.applyFromEvent(null);
    ok('applyFromEvent(null) — 예외 0 · not-field-world', aeNull && aeNull.ok === false && aeNull.ignored === true);

    /* syncFromGame — WorldHub.getTheme / D.game.worldHub.theme */
    s.D.game = { worldHub: { theme: 'city' } };
    const rs = await K.syncFromGame();
    ok('syncFromGame — D.game.worldHub.theme=city 반영', rs.ok === true && rs.theme === 'city' && K.currentTheme() === 'city');
    s.sb.WorldHub = { getTheme: function () { return 'forest'; } };
    const rs2 = await K.syncFromGame();
    ok('syncFromGame — WorldHub.getTheme 우선(forest)', rs2.ok === true && rs2.theme === 'forest' && K.currentTheme() === 'forest');

    /* boot · hookFieldBuild */
    const hooked = K.hookFieldBuild();
    ok('hookFieldBuild — 1회 래핑', hooked === true && W.buildFieldScene.__v153kwHooked === true);
    const wrappedRef = W.buildFieldScene;
    K.hookFieldBuild();
    ok('hookFieldBuild 재호출 — 이중 래핑 0', W.buildFieldScene === wrappedRef);
    const scene2 = new tp.FakeGroup(); scene2.name = 'field-scene-2';
    W.field.scene = scene2;
    const built = W.buildFieldScene();
    await settle();
    ok('buildFieldScene 훅 — 새 scene 에 현재 테마(forest) 자동 재적용', built === 'built' && K.currentTheme() === 'forest' && K.getGroup().parent === scene2 && scene2.children.length === 1, { theme: K.currentTheme(), n: scene2.children.length });
    const rF4 = await K.applyTheme('forest');
    ok('새 scene 적용 후 같은 테마 재요청 — 새 scene 그룹 재사용(reused) · 부모 scene2', rF4.ok === true && rF4.reused === true && K.getGroup().parent === scene2 && scene2.children.length === 1);
    ok('boot() — 예외 0 · 중복 부팅 카운터 1', K.boot() === true && K.stats.boots >= 1);
  }

  /* ================================================================ [4] 저사양 12 캡 */
  console.log('\n[4] 저사양 12캡 — CPL_LOWSPEC · data-cpl-lowspec · W.particleScale');
  {
    async function runWith(opts, theme) {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup });
      const W = { field: { scene: scene, solids: [], occluders: [] } };
      const s = makeSandbox(Object.assign({ three: tp, catalog: cat, W: W }, opts));
      const r = await s.K.applyTheme(theme || 'medieval');
      return { r: r, s: s };
    }
    const low = await runWith({ cplLowspec: { tier: 'low' } });
    ok('CPL_LOWSPEC low — isLowSpec true · cap 12 · placed 17(근경 5+외곽 12)', low.s.K.isLowSpec() === true && low.s.K.capFor() === 12 && low.r.ok === true && low.r.placed === 17 && low.r.nearPlaced === 5 && low.r.outerPlaced === 12 && low.r.cap === 12 && low.r.lowSpec === true && low.s.K.getGroup().children.length === 17, low.r);
    ok('저사양 12 — 성·풍차·시장·가로등 핵심 구성 유지', ['building_castle_blue', 'building_windmill_blue', 'building_market_blue', 'streetlight'].every(function (id) { return low.r.positions.some(function (p) { return p.id === id; }); }));
    ok('저사양 12 — 근경 5 + 외곽 12(24캡의 외곽 첫 12개와 동일)', JSON.stringify(low.r.positions.map(function (p) { return p.id + '@' + p.x + ',' + p.z; })) === JSON.stringify(K0.planNearPositions('medieval').concat(K0.planPositions('medieval', { cap: 12 })).map(function (p) { return p.id + '@' + p.x + ',' + p.z; })));

    const ultra = await runWith({ cplLowspec: { tier: 'ultra' } }, 'city');
    ok('CPL_LOWSPEC ultra — 12캡 · city 17(근경 5+외곽 12)', ultra.r.ok === true && ultra.r.placed === 17 && ultra.s.K.capFor() === 12);
    const mid = await runWith({ cplLowspec: { tier: 'mid' } }, 'city');
    ok('CPL_LOWSPEC mid — 24캡 · city 29', mid.r.ok === true && mid.r.placed === 29 && mid.s.K.isLowSpec() === false);
    const high = await runWith({ cplLowspec: { tier: 'high' } }, 'forest');
    ok('CPL_LOWSPEC high — 24캡 · 29', high.r.ok === true && high.r.placed === 29);
    const none = await runWith({}, 'forest');
    ok('저사양 신호 없음 — 24캡 · 29', none.r.ok === true && none.s.K.isLowSpec() === false && none.r.placed === 29);

    const docEnv = await runWith({ document: { readyState: 'complete', documentElement: { getAttribute: function (k) { return k === 'data-cpl-lowspec' ? 'low' : null; } } } }, 'forest');
    ok('document data-cpl-lowspec=low — 12캡 · 17', docEnv.s.K.isLowSpec() === true && docEnv.r.placed === 17, docEnv.r.placed);

    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const W = { particleScale: 0.4, field: { scene: scene, solids: [], occluders: [] } };
      const s = makeSandbox({ three: tp, catalog: makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup }), W: W });
      const r = await s.K.applyTheme('forest');
      ok('W.particleScale 0.4(초절약 프리셋) — 저사양 12캡 · 17', s.K.isLowSpec() === true && r.ok === true && r.placed === 17, r.placed);

      const s2 = makeSandbox({ three: tp, catalog: makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup }), W: W });
      s2.K.setLowSpec(true);
      ok('setLowSpec(true) — cap 12', s2.K.isLowSpec() === true && s2.K.capFor() === 12);
      s2.K.setLowSpec(false);
      ok('setLowSpec(false) — cap 24 (자동 무시)', s2.K.isLowSpec() === false && s2.K.capFor() === 24);
      s2.K.setLowSpec(null);
      ok('setLowSpec(null) — 자동 복귀(W.particleScale 0.4 → true)', s2.K.isLowSpec() === true);
      s2.K.setCap(5);
      ok('setCap(5) — planPositions 기본 캡 5', s2.K.capFor() === 5 && s2.K.planPositions('forest').length === 5);
      s2.K.setCap(null);
      ok('setCap(null) — 복원', s2.K.capFor() === 12);
    }
  }

  /* ================================================================ [5] 메모리 · 공유 dispose · solids */
  console.log('\n[5] 메모리 — 공유 원본 dispose 0 · 비공유 dispose · solids 등록/제거 · 12연속 전환');
  {
    const tp = makeThree();
    const scene = new tp.FakeGroup(); scene.name = 'field-scene';
    const dummySolid = { x: 0, z: 0, r: 1, kind: 'existing' };
    const field = { scene: scene, solids: [dummySolid], occluders: [] };
    const W = { field: field };
    const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup });
    const s = makeSandbox({ three: tp, catalog: cat, W: W });
    const K = s.K;
    const allRes = function () {
      let g = 0, m = 0, t = 0;
      for (const k in cat._entries) {
        const r = cat._entries[k].res;
        g += r.geo.disposed; m += r.mat.disposed; t += r.tex.disposed;
      }
      return { geo: g, mat: m, tex: t, n: Object.keys(cat._entries).length };
    };

    const r1 = await K.applyTheme('forest');
    ok('forest 적용 — 공유 자원 표시됨(inspect.unshared 0 · meshes 29)', r1.ok === true && K.inspect().meshes === 29 && K.inspect().unshared === 0, K.inspect());
    const gF = K.getGroup();
    const treeEntry = cat._entries['forest/tree_1_c_color1'];
    let sharesGeo = 0, sharesMat = 0, totalMesh = 0;
    gF.traverse(function (n) { if (n.isMesh) { totalMesh++; if (n.geometry === treeEntry.res.geo) sharesGeo++; if (n.material === treeEntry.res.mat) sharesMat++; } });
    ok('클론은 원본 GLTF 의 geometry·material 을 그대로 공유(복제 0)', sharesGeo >= 1 && sharesMat >= 1 && totalMesh === 29, { sharesGeo: sharesGeo, sharesMat: sharesMat, totalMesh: totalMesh });
    ok('inspect — lines 0 · sprites 0 · points 0 · rings 0', K.inspect().lines === 0 && K.inspect().sprites === 0 && K.inspect().points === 0 && K.inspect().rings === 0);
    const solidsAfterForest = field.solids.length;
    const roadCountF = r1.positions.filter(function (p) { return p.role === 'road'; }).length;
    ok('Fd.solids 에 고체 소품 등록(v153 표식) · 도로 제외', solidsAfterForest === 1 + (29 - roadCountF) && field.solids.slice(1).every(function (q) { return q.v153 === true && q.kind.indexOf('theme-') === 0; }), { n: solidsAfterForest, road: roadCountF });

    const r2 = await K.applyTheme('medieval');
    ok('medieval 전환 — 이전 forest 그룹 제거 · disposed 0 · skippedShared > 0 (MobilePerf 없음 → 자체 폴백)',
      r2.ok === true && gF.parent === null && gF.children.length === 0 && r2.disposed === 0 && r2.skippedShared > 0, { dp: r2.disposed, sk: r2.skippedShared });
    const res2 = allRes();
    ok('원본 GLTF 자원 dispose 0 (전환 후에도 캐시 온전)', res2.geo === 0 && res2.mat === 0 && res2.tex === 0, res2);
    ok('forest 그룹의 클론 노드가 비운 뒤에도 캐시 gltf scene 은 자식 유지', treeEntry.gltf.scene.children.length === 1);
    ok('medieval 전환 — forest 의 v153 solid 제거 · 새 v153 solid 만 존재',
      field.solids[0] === dummySolid && field.solids.filter(function (q) { return q.v153; }).length === solidsAfterForest - 1 + 0 || field.solids.filter(function (q) { return q.v153; }).length === r2.positions.filter(function (p) { return p.role !== 'road'; }).length,
      { total: field.solids.length, v153: field.solids.filter(function (q) { return q.v153; }).length });

    const r3 = await K.applyTheme('city');
    ok('city 전환 — ok 29 · medieval 그룹 제거', r3.ok === true && r3.placed === 29);
    const r4 = await K.applyTheme('plaza');
    ok('plaza — 테마 그룹 0 · v153 solid 0 · 기존 solid 만 남음', r4.ok === true && field.solids.length === 1 && field.solids[0] === dummySolid && scene.children.length === 0, { solids: field.solids.length, child: scene.children.length });
    const res4 = allRes();
    ok('전환 누적 — 원본 자원 dispose 여전히 0', res4.geo === 0 && res4.mat === 0 && res4.tex === 0, res4);
    ok('stats — disposed 0 · skippedShared > 0 · teardown ≥ 3', K.stats.disposed === 0 && K.stats.skippedShared > 0 && K.stats.teardown >= 3, { dp: K.stats.disposed, sk: K.stats.skippedShared, td: K.stats.teardown });

    /* 12연속 전환 — 누수 0 */
    const seqThemes = ['forest', 'medieval', 'city', 'forest', 'city', 'medieval', 'forest', 'medieval', 'city', 'plaza', 'forest', 'city'];
    let lastRes = null;
    for (const t of seqThemes) lastRes = await K.applyTheme(t);
    ok('12연속 전환 후 — 마지막 city 29개 · scene 테마 그룹 정확히 1개 · 자식 29',
      lastRes.ok === true && lastRes.theme === 'city' && lastRes.placed === 29 && scene.children.length === 1 && scene.children[0] === K.getGroup() && K.getGroup().children.length === 29,
      { n: scene.children.length, th: K.currentTheme() });
    ok('12연속 전환 — 원본 자원 dispose 0 · 캐시 모델 수 그대로(재다운로드 0)', (function () { const a = allRes(); return a.geo === 0 && a.mat === 0 && a.tex === 0; })() && Object.keys(cat._entries).length === cat._gltfCount());
    ok('12연속 전환 — v153 solid 수 = 현재 테마 고체 소품 수', field.solids.filter(function (q) { return q.v153; }).length === lastRes.positions.filter(function (p) { return p.role !== 'road'; }).length);
    const d = K.disposeCurrent();
    ok('disposeCurrent — 그룹 제거 · children 0 · v153 solid 0 · 남은 테마 그룹 0', d.removed === 1 && K.inspect().hasGroup === false && scene.children.length === 0 && field.solids.length === 1 && K.currentTheme() === 'plaza');

    /* MobilePerf 경로 */
    {
      const tp2 = makeThree(); const scene2 = new tp2.FakeGroup();
      const field2 = { scene: scene2, solids: [], occluders: [] };
      const MP = makeMobilePerf();
      const cat2 = makeFakeCatalog(K0, { FakeGroup: tp2.FakeGroup });
      const s2 = makeSandbox({ three: tp2, catalog: cat2, W: { field: field2 }, mobilePerf: MP });
      const K2 = s2.K;
      const a1 = await K2.applyTheme('forest');
      const g1 = K2.getGroup();
      const a2 = await K2.applyTheme('city');
      ok('MobilePerf 경로 — markShared 호출 · 원본 자원 등록', MP._calls.markShared > 0 && a1.ok === true && a2.ok === true, { marked: MP._calls.markShared });
      ok('MobilePerf.disposeTree(group,{skipShared:true}) 호출 · 비공유 dispose 0 · skipped > 0',
        MP._calls.disposeTree >= 1 && MP._last.skipShared === true && a2.disposed === 0 && a2.skippedShared > 0 && MP._last.geometries === 0 && MP._last.materials === 0 && MP._last.textures === 0,
        { calls: MP._calls.disposeTree, last: MP._last, dp: a2.disposed, sk: a2.skippedShared });
      let srcDisposed = 0;
      for (const k in cat2._entries) { const r = cat2._entries[k].res; srcDisposed += r.geo.disposed + r.mat.disposed + r.tex.disposed; }
      ok('MobilePerf 경로 — 원본 자원 dispose 0 · 이전 그룹 분리', srcDisposed === 0 && g1.parent === null && g1.children.length === 0, srcDisposed);
      /* 같은 clone 에 비공유 자원이 있으면 그것만 dispose 되는지(MobilePerf fake 로직 + 모듈 skipShared 전달 확인) */
      const a3 = await K2.applyTheme('plaza');
      ok('MobilePerf 경로 — plaza 전환도 skipShared 로 해제', a3.ok === true && MP._last.skipShared === true && srcDisposed === 0);
    }

    /* 자체 폴백: 비공유 자원만 dispose (가짜 비공유 지오메트리를 그룹에 끼워 검증) */
    {
      const tp3 = makeThree(); const scene3 = new tp3.FakeGroup();
      const cat3 = makeFakeCatalog(K0, { FakeGroup: tp3.FakeGroup });
      const s3 = makeSandbox({ three: tp3, catalog: cat3, W: { field: { scene: scene3, solids: [], occluders: [] } } });
      const K3 = s3.K;
      await K3.applyTheme('forest');
      const g = K3.getGroup();
      const ownGeo = { isBufferGeometry: true, name: 'own-geo', disposed: 0, userData: {}, dispose: function () { this.disposed++; } };
      const ownTex = { isTexture: true, name: 'own-tex', disposed: 0, userData: {}, dispose: function () { this.disposed++; } };
      const ownMat = { name: 'own-mat', map: ownTex, disposed: 0, userData: {}, dispose: function () { this.disposed++; } };
      const extra = new tp3.FakeMesh(ownGeo, ownMat); extra.name = 'own-extra'; g.add(extra);
      const rNext = await K3.applyTheme('plaza');
      ok('자체 폴백 — 비공유 geometry/material/texture 만 정확히 dispose(각 1) · 공유 원본 0',
        ownGeo.disposed === 1 && ownMat.disposed === 1 && ownTex.disposed === 1 && rNext.disposed === 3, { g: ownGeo.disposed, m: ownMat.disposed, t: ownTex.disposed, r: rNext.disposed });
      let srcDisposed = 0;
      for (const k in cat3._entries) { const r = cat3._entries[k].res; srcDisposed += r.geo.disposed + r.mat.disposed + r.tex.disposed; }
      ok('자체 폴백 — 공유 원본 dispose 0', srcDisposed === 0, srcDisposed);
    }
  }

  /* ================================================================ [6] 미로드 · 예외 0 */
  console.log('\n[6] 미로드/예외 0 — KayKitCatalog · GLTFLoader · scene · 로드 실패 · 경합');
  {
    /* KayKitCatalog 없음 */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const s = makeSandbox({ three: tp, catalog: null, W: { field: { scene: scene, solids: [] } } });
      let threw = false, r;
      try { r = await s.K.applyTheme('forest'); } catch (e) { threw = true; }
      ok('KayKitCatalog 없음 — 예외 0 · ok:false no-kaykit-catalog', threw === false && r && r.ok === false && r.reason === 'no-kaykit-catalog', r);
      const r2 = await s.K.applyFromEvent({ world: 'medieval' });
      ok('KayKitCatalog 없음 — 이벤트 경로도 조용히 ok:false', r2.ok === false && r2.reason === 'no-kaykit-catalog' && r2.theme === 'medieval');
      s.K.bindEvents();
      let evThrew = false;
      try { s.sb.dispatchEvent({ type: 'cpl:world', detail: { world: 'city' } }); await settle(); } catch (e) { evThrew = true; }
      ok('KayKitCatalog 없음 — cpl:world 이벤트 예외 0 · scene 무변', evThrew === false && scene.children.length === 0 && s.K.currentTheme() === 'plaza', { n: scene.children.length, t: s.K.currentTheme() });
    }
    /* THREE / GLTFLoader 없음 */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup });
      const s1 = makeSandbox({ three: null, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r1 = await s1.K.applyTheme('forest');
      ok('THREE 없음 — 예외 0 · no-gltf-loader', r1.ok === false && r1.reason === 'no-gltf-loader', r1);
      const s2 = makeSandbox({ three: { THREE: { Group: tp.FakeGroup } }, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r2 = await s2.K.applyTheme('forest');
      ok('THREE.GLTFLoader 없음 — 예외 0 · no-gltf-loader', r2.ok === false && r2.reason === 'no-gltf-loader', r2);
    }
    /* scene 없음 */
    {
      const tp = makeThree();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup });
      const s = makeSandbox({ three: tp, catalog: cat });
      const r = await s.K.applyTheme('forest');
      ok('scene 없음(D.W.field 없음) — 예외 0 · no-scene', r.ok === false && r.reason === 'no-scene', r);
    }
    /* loadCatalog 필요 */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, ready: false });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r = await s.K.applyTheme('forest');
      ok('카탈로그 미준비 → loadCatalog() 1회 후 성공', r.ok === true && r.placed === 29 && cat._calls.loadCatalog === 1 && cat.isReady() === true, { ok: r.ok, lc: cat._calls.loadCatalog });
    }
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, ready: false, loadCatalogRejects: true });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r = await s.K.applyTheme('forest');
      ok('카탈로그 loadCatalog 실패 — 예외 0 · catalog-load-failed', r.ok === false && r.reason === 'catalog-load-failed' && scene.children.length === 0, r);
    }
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, ready: false });
      delete cat.loadCatalog;
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r = await s.K.applyTheme('forest');
      ok('카탈로그 미준비 + loadCatalog 없음 — catalog-not-ready', r.ok === false && r.reason === 'catalog-not-ready', r);
    }
    /* loadTheme 실패 */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, loadThemeRejects: true });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      let threw = false, r;
      try { r = await s.K.applyTheme('forest'); } catch (e) { threw = true; }
      ok('loadTheme 거부 — 예외 0 · theme-load-failed · error 문자열 · scene 무변', threw === false && r.ok === false && r.reason === 'theme-load-failed' && typeof r.error === 'string' && r.error.length > 0 && scene.children.length === 0 && s.K.currentTheme() === 'plaza', r);
    }
    /* 빈 모델 */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, emptyTheme: 'city' });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r = await s.K.applyTheme('city');
      ok('loadTheme 결과 모델 0 — ok:false no-models', r.ok === false && r.reason === 'no-models' && scene.children.length === 0, r);
    }
    /* gltf 전부 null → no-clone */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const ids = K0.PLANS.city.map(function (e) { return e[0]; });
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, nullGltfIds: ids });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r = await s.K.applyTheme('city');
      ok('모든 gltf null — ok:false no-clone · missing 채움 · scene 무변', r.ok === false && r.reason === 'no-clone' && r.missing.length > 0 && scene.children.length === 0, { reason: r.reason, missing: r.missing.length });
    }
    /* 부분 누락 */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, missingIds: ['tree_1_c_color1'] });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r = await s.K.applyTheme('forest');
      const usedCount = K0.PLANS.forest.slice(0, 24).filter(function (e) { return e[0] === 'tree_1_c_color1'; }).length + K0.NEAR_PLANS.forest.filter(function (e) { return e[0] === 'tree_1_c_color1'; }).length;
      ok('모델 1종 누락 — ok true · placed ' + (29 - usedCount) + ' · missing=' + usedCount + '개 [tree_1_c_color1]', r.ok === true && r.placed === 29 - usedCount && r.missing.length === usedCount && r.missing.every(function (x) { return x === 'tree_1_c_color1'; }), { n: r.placed, m: r.missing });
    }
    /* 보조 모델(city/streetlight) 실패 */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, extraRejects: true });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [] } } });
      const r = await s.K.applyTheme('medieval');
      const lampsIn24 = K0.PLANS.medieval.slice(0, 24).filter(function (e) { return e[3] && e[3].pack === 'city'; }).length;
      ok('보조 모델 실패 — 예외 0 · 가로등만 건너뛰고 ok true · placed ' + (29 - lampsIn24),
        r.ok === true && r.placed === 29 - lampsIn24 && r.missing.filter(function (x) { return x === 'streetlight'; }).length === lampsIn24, { n: r.placed, m: r.missing });
    }
    /* 경합 — 느린 forest 뒤에 빠른 city */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, themeDelay: { forest: 60 } });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [], occluders: [] } } });
      const p1 = s.K.applyTheme('forest');
      const p2 = s.K.applyTheme('city');
      const r2 = await p2;
      const r1 = await p1;
      ok('경합 — 먼저 요청 forest 는 superseded · 나중 city 가 적용', r2.ok === true && r2.theme === 'city' && r1.ok === false && r1.reason === 'superseded', { r1: r1.reason, r2: r2.ok });
      await tick(90);
      ok('경합 — scene 에는 city 그룹 1개만 · currentTheme city · placed 29', scene.children.length === 1 && scene.children[0] === s.K.getGroup() && s.K.currentTheme() === 'city' && s.K.inspect().placed === 29, { n: scene.children.length, t: s.K.currentTheme() });
      ok('경합 — loadTheme 는 둘 다 호출됨(forest, city)', cat._calls.loadTheme.length === 2 && cat._calls.loadTheme[0] === 'forest' && cat._calls.loadTheme[1] === 'city', cat._calls.loadTheme);
    }
    /* 경합2 — pending 중 plaza 를 누르면 pending 테마가 뜨지 않는다 */
    {
      const tp = makeThree(); const scene = new tp.FakeGroup();
      const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup, themeDelay: { medieval: 50 } });
      const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [], occluders: [] } } });
      const p1 = s.K.applyTheme('medieval');
      const rp = await s.K.applyTheme('plaza');
      await tick(80);
      const r1 = await p1;
      ok('경합2 — pending medieval 중 plaza → plaza 유지 · medieval superseded · scene 비어 있음', rp.ok === true && rp.hidden === true && r1.ok === false && r1.reason === 'superseded' && scene.children.length === 0 && s.K.currentTheme() === 'plaza', { r1: r1.reason, n: scene.children.length, t: s.K.currentTheme() });
    }
    /* 잘못된 입력 · 안전한 부팅 */
    {
      const s = makeSandbox({ three: makeThree(), catalog: null, addEvent: false });
      const bad = await s.K.applyTheme(undefined);
      ok('applyTheme(undefined) — 예외 0 · unknown-theme', bad.ok === false && bad.reason === 'unknown-theme');
      const bad2 = await s.K.applyTheme('ocean');
      ok('applyTheme("ocean") — unknown-theme', bad2.ok === false && bad2.reason === 'unknown-theme');
      ok('addEventListener 없는 환경 — bindEvents false · boot 예외 0 · hookFieldBuild false', s.K.bindEvents() === false && s.K.boot() === true && s.K.hookFieldBuild() === false);
      ok('boot() — KayKitCatalog 없어도 예외 0 · stats.boots ≥ 1', s.K.stats.boots >= 1);
      ok('inspect() — 그룹 없을 때도 예외 0 · 문자열 반환', s.K.inspect().hasGroup === false && s.K.inspect().placed === 0);
      ok('disposeCurrent() — 그룹 없을 때 removed 0', s.K.disposeCurrent().removed === 0);
      ok('stats.errors — 예외 카운터 0 유지', s.K.stats.errors === 0, s.K.stats.errors);
    }
  }

  /* ================================================================ [7] SAVE_KEY/SAVE_VERSION 불변 */
  console.log('\n[7] SAVE_KEY/SAVE_VERSION 불변 · 저장 호출 0');
  {
    const tp = makeThree(); const scene = new tp.FakeGroup();
    const cat = makeFakeCatalog(K0, { FakeGroup: tp.FakeGroup });
    const storage = { get: 0, set: 0 };
    const ls = {
      getItem: function () { storage.get++; throw new Error('localStorage should not be read'); },
      setItem: function () { storage.set++; throw new Error('localStorage should not be written'); },
      removeItem: function () { storage.set++; throw new Error('localStorage should not be touched'); }
    };
    const s = makeSandbox({ three: tp, catalog: cat, W: { field: { scene: scene, solids: [], occluders: [] } }, localStorage: ls, game: { coins: 123 } });
    const before = { k: s.D.SAVE_KEY, v: s.D.SAVE_VERSION, g: JSON.stringify(s.D.game) };
    await s.K.applyTheme('forest');
    await s.K.applyTheme('medieval');
    await s.K.applyTheme('city');
    await s.K.applyTheme('plaza');
    s.K.bindEvents();
    s.sb.dispatchEvent({ type: 'cpl:world', detail: { world: 'forest' } });
    await settle();
    s.K.disposeCurrent();
    ok('SAVE_KEY 불변', s.D.SAVE_KEY === before.k && before.k === 'cube-pet-land-v24-save');
    ok('SAVE_VERSION 불변', s.D.SAVE_VERSION === before.v && before.v === 24);
    ok('D.game 변경 0 (모듈은 저장 상태를 만들거나 고치지 않음)', JSON.stringify(s.D.game) === before.g);
    ok('localStorage 호출 0 (읽기 · 쓰기 · 삭제 모두 0)', storage.get === 0 && storage.set === 0, storage);
  }

  /* ================================================================ [8] 공개 API · 플랜 정합 */
  console.log('\n[8] 공개 API 계약 · PLANS/SIZES 정합');
  {
    ok('window.KayKitWorlds · CPL.KayKitWorlds · CPL.V153KayKitWorlds 동일', (function () {
      const s = makeSandbox({ three: makeThree(), catalog: null });
      return s.sb.KayKitWorlds === s.D.KayKitWorlds && s.D.KayKitWorlds === s.D.V153KayKitWorlds && typeof s.sb.KayKitWorlds.applyTheme === 'function';
    })());
    ok('version 153 · name KayKitWorlds', K0.version === 153 && K0.name === 'KayKitWorlds');
    ok('FIELD_THEMES 순서 [plaza, forest, medieval, city]', JSON.stringify(K0.FIELD_THEMES) === JSON.stringify(['plaza', 'forest', 'medieval', 'city']));
    ok('필수 API 함수 노출', ['applyTheme', 'applyFromEvent', 'syncFromGame', 'planPositions', 'checkSpot', 'buildObstacles', 'inspect', 'disposeCurrent', 'bindEvents', 'hookFieldBuild', 'boot', 'setLowSpec', 'setCap', 'capFor', 'isLowSpec', 'currentTheme', 'getGroup', 'placedList'].every(function (k) { return typeof K0[k] === 'function'; }));
    ok('PLANS 키 = forest/medieval/city', JSON.stringify(Object.keys(K0.PLANS).sort()) === JSON.stringify(['city', 'forest', 'medieval']));
    let noSize = 0, badSize = 0, total = 0;
    for (const theme in K0.PLANS) {
      for (const raw of K0.PLANS[theme]) {
        total++;
        const id = raw[0];
        const sz = K0.SIZES[id];
        if (!sz) noSize++;
        else if (!(sz.length === 3 && sz[0] > 0 && sz[1] > 0 && sz[2] > 0)) badSize++;
        if (!raw[1] || !(raw[2] > 0)) badSize++;
      }
    }
    ok('계획 항목 ' + total + '개 전부 SIZES 보유 · 크기 양수 · 역할/배율 유효', noSize === 0 && badSize === 0, { total: total, noSize: noSize, badSize: badSize });
    ok('SIZES 표 — 남는 미사용 키 없음(계획 id 부분집합)', (function () {
      const used = {};
      for (const theme in K0.PLANS) for (const raw of K0.PLANS[theme]) used[raw[0]] = 1;
      return Object.keys(K0.SIZES).every(function (k) { return used[k] === 1; });
    })());

    if (REAL_CATALOG) {
      let missingInCat = 0, featuredMiss = 0, sizeMismatch = 0;
      const packOf = { forest: 'forest', medieval: 'medieval', city: 'city' };
      for (const theme in K0.PLANS) {
        const feats = REAL_CATALOG.themes[theme].featured || [];
        const mm = {};
        REAL_CATALOG.packs[packOf[theme]].models.forEach(function (m) { mm[m.id] = m; });
        for (const raw of K0.PLANS[theme]) {
          const e = K0.normalizeEntry(theme, raw, 0);
          const pk = REAL_CATALOG.packs[e.pack]; if (!pk) { missingInCat++; continue; }
          const m = pk.models.filter(function (x) { return x.id === e.id; })[0];
          if (!m) { missingInCat++; continue; }
          if (e.pack === packOf[theme] && feats.indexOf(e.id) < 0) featuredMiss++;
          const sz = K0.SIZES[e.id];
          if (!sz || !m.size || !approx(sz[0], m.size[0], 0.011) || !approx(sz[1], m.size[1], 0.011) || !approx(sz[2], m.size[2], 0.011)) sizeMismatch++;
        }
      }
      ok('실제 catalog.json — 계획 모델 전부 실재 · 테마 featured 포함 · SIZES 일치', missingInCat === 0 && featuredMiss === 0 && sizeMismatch === 0, { missingInCat, featuredMiss, sizeMismatch });
    } else {
      ok('catalog.json 없는 단독 브랜치 — 내장 SIZES 로 전 테마 배치 계산 가능(실제 카탈로그는 병합 시 대조)', K0.planPositions('forest').length === 24 && K0.planPositions('medieval').length === 24 && K0.planPositions('city').length === 24);
    }
    ok('THEME_LABEL 4테마 한글 이름', K0.THEME_LABEL.forest.ko === '에메랄드 숲' && K0.THEME_LABEL.medieval.ko === '중세 왕국' && K0.THEME_LABEL.city.ko === '모던 시티' && K0.THEME_LABEL.plaza.ko === '햇살 광장');
    ok('경로/폴더 계약 — 신규 독립 모듈 + 전용 테스트 2파일만', fs.existsSync(MODULE_PATH) && fs.existsSync(__filename));
  }

  console.log('\n====================================================');
  console.log('v153-kaykit-worlds.test.js — CHECKS ' + CHECKS + ' · PASS ' + PASS + ' · FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:'); FAILS.forEach(function (f) { console.log('  -', f); }); process.exitCode = 1; }
  else console.log('ALL PASS (exit 0)');
})();
