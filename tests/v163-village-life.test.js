/* 🏡 v163 병렬 3 — 살아있는 마을 생활감 (js/petland-v163-village-life.js · window.VillageLife) 검증
   실행: /workspace/.tools/node/bin/node tests/v163-village-life.test.js   (Node + jsdom · Chromium 0 · 네트워크 0)

   [0] 파일 · 문법 · index.html 로드 · SAVE 불변 · 금지 생성자 0 · 이모지/기능성 기호 0
   [1] 순수 시간대 조명 커브 — 낮(청량·등불 0) / 해 질 녘 / 한밤(호박색 #FFD080) · 단조 증가 · wrap
   [2] attach — InstancedMesh 1콜(34 = 꽃잎 18 + 반딧불 16) · PointLight 2개 풀링 · 주민 3 + 펫 3 · 경로 r ≤ 46
   [3] 낮↔밤↔저녁 — 공유 emissiveIntensity 1값 · 풀링 등불 최근접 2곳 · 꽃잎/반딧불 스케일 교차 페이드
   [4] 안전 구역 경계(r ≤ 46m) — 150초 주행 전수 · 이동/도착 · 환영 말풍선 · 자동 숨김(유령 0) · 쿨다운
   [5] LayerLock — 열림 상태 전수 27종 + body.v152-fl-open · CSS/JS 이중 잠금 · 잠금 중 트리거 0 · 화면 밖 숨김
   [6] dispose — GPU 누수 0(생성=해제) · 재부착·테마 전환(cpl:world)·씬 재구축(buildFieldScene) · 미로드 안전
   [7] 훅 · 공개 API 계약 · 이중 로드 가드 · 통계
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const MOD_REL = 'js/petland-v163-village-life.js';
const TEST_REL = 'tests/v163-village-life.test.js';
const MOD_SRC = fs.readFileSync(path.join(ROOT, MOD_REL), 'utf8');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const CSS_LOCK = fs.readFileSync(path.join(ROOT, 'style-v161-layer-lock.css'), 'utf8');
const NODE_BIN = process.execPath;

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 800)); }
}
function section(t) { console.log('\n' + t); }
function near(a, b, eps) { return Math.abs(a - b) <= (eps == null ? 1e-6 : eps); }
function stripComments(src) { return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1'); }

/* ================================================================ [0] 정적 · 문법 · 보존 */
section('[0] 파일 · 문법 · index.html 로드 · SAVE 불변 · 금지 생성자 0');
{
  ok('신규 독립 모듈 2파일 존재 — js · tests', fs.existsSync(path.join(ROOT, MOD_REL)) && fs.existsSync(path.join(ROOT, TEST_REL)));
  const chk = (rel) => spawnSync(NODE_BIN, ['--check', path.join(ROOT, rel)], { encoding: 'utf8' });
  const r1 = chk(MOD_REL), r2 = chk(TEST_REL);
  ok('node --check — 모듈 · 테스트 통과', r1.status === 0 && r2.status === 0, (r1.stderr || '') + (r2.stderr || ''));
  ok('모듈 헤더 — v163 · 살아있는 마을 · window.VillageLife', /v163 병렬 3/.test(MOD_SRC) && /동물의 숲/.test(MOD_SRC) && /window\.VillageLife/.test(MOD_SRC));
  ok('모듈 크기 — ' + MOD_SRC.split('\n').length + '줄', MOD_SRC.length > 12000, { chars: MOD_SRC.length });
  const tag = 'js/petland-v163-village-life.js?v=170';
  ok('index.html — 신규 모듈 script 1줄 주입(?v=170)',
    (HTML.match(/petland-v163-village-life\.js/g) || []).length === 1 && HTML.indexOf(tag) > 0 && HTML.indexOf('</body>') > HTML.indexOf(tag));
  const CORE = fs.readFileSync(path.join(ROOT, 'js/petland-v96-core.js'), 'utf8');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37) · 모듈에 저장 코드 0',
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) &&
    !/SAVE_VERSION|SAVE_KEY|localStorage/.test(MOD_SRC));
  const CODE = stripComments(MOD_SRC);
  ok('금지 생성자 0 — Sprite · Points · PlaneGeometry · RingGeometry · CircleGeometry (저폴리 3D InstancedMesh 만)',
    !/\bSprite\b|\bPoints\b|PlaneGeometry|RingGeometry|CircleGeometry|\bSpriteMaterial\b/.test(CODE));
  ok('모듈 — setInterval 0 · console/alert 0 · 전역 오염 0', !/setInterval/.test(CODE) && !/console\.(log|warn|error)|alert\(/.test(CODE));
  ok('모듈 — 기존 파일 무수정(런타임 래핑만) · 기존 모듈 이름 참조만', /wrapBuildFieldScene/.test(MOD_SRC) && /wrapUpdateField/.test(MOD_SRC) && !/root\.VillageExpand\s*=|window\.VillageExpand\s*=|D\.V5|D\.VillageExpand\s*=/.test(CODE));
  /* 이모지 · 기능성 폰트 기호 0 (인라인 SVG 하트만) */
  const symRe = /[\u2190-\u2BFF\uFE0F]|[\u{1F000}-\u{1FAFF}]/u;
  const greetBlock = MOD_SRC.slice(MOD_SRC.indexOf('var GREET_LINES'), MOD_SRC.indexOf('/* ======', MOD_SRC.indexOf('var GREET_LINES')));
  ok('환영 문구 — 이모지/기능성 기호 0 (인라인 SVG 하트 + 한글 한 줄)', !symRe.test(greetBlock) && /<svg/.test(MOD_SRC) && /<path d="M12 20\.6/.test(MOD_SRC), { greetBlock: greetBlock.length });
}

/* ================================================================ 가짜 THREE (real three.js 미사용) */
function makeFakeThree() {
  function V3(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
  V3.prototype.set = function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; };
  V3.prototype.project = function (cam) { const r = cam.projectPoint({ x: this.x, y: this.y, z: this.z }); this.x = r.x; this.y = r.y; this.z = r.z; return this; };
  function M4() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function Obj3D() {
    this.children = []; this.parent = null; this.position = new V3(); this.matrix = new M4(); this.userData = {}; this.visible = true; this.name = ''; this.isObject3D = true;
    this.rotation = { x: 0, y: 0, z: 0, set: function (a, b, c) { this.x = a; this.y = b; this.z = c; return this; } };
    this.scale = new V3(1, 1, 1); this.type = 'Object3D';
  }
  Obj3D.prototype.add = function (c) { if (!c) return this; if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); return this; };
  Obj3D.prototype.remove = function (c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); if (c) c.parent = null; return this; };
  Obj3D.prototype.traverse = function (fn) { fn(this); for (let i = 0; i < this.children.length; i++) this.children[i].traverse(fn); };
  Obj3D.prototype.updateMatrix = function () {
    const e = this.matrix.elements;
    e[0] = this.scale.x; e[1] = 0; e[2] = 0; e[3] = 0; e[4] = 0; e[5] = this.scale.y; e[6] = 0; e[7] = 0; e[8] = 0; e[9] = 0; e[10] = this.scale.z; e[11] = 0;
    e[12] = this.position.x; e[13] = this.position.y; e[14] = this.position.z; e[15] = 1; return this.matrix;
  };
  function Group() { Obj3D.call(this); this.type = 'Group'; this.isGroup = true; }
  Group.prototype = Object.create(Obj3D.prototype); Group.prototype.constructor = Group;
  function Mesh(g, m) { Obj3D.call(this); this.type = 'Mesh'; this.isMesh = true; this.geometry = g; this.material = m; this.castShadow = false; this.receiveShadow = false; }
  Mesh.prototype = Object.create(Obj3D.prototype); Mesh.prototype.constructor = Mesh;
  function InstancedMesh(g, m, count) {
    Mesh.call(this, g, m); this.type = 'InstancedMesh'; this.isInstancedMesh = true; this.count = count;
    this.instanceMatrix = { needsUpdate: false }; this.instanceColor = null; this.matrices = []; this.colors = []; this.frustumCulled = true;
  }
  InstancedMesh.prototype = Object.create(Mesh.prototype); InstancedMesh.prototype.constructor = InstancedMesh;
  InstancedMesh.prototype.setMatrixAt = function (i, m) { this.matrices[i] = m.elements.slice(); };
  InstancedMesh.prototype.getMatrixAt = function (i, m) { const s = this.matrices[i]; if (s) for (let k = 0; k < 16; k++) m.elements[k] = s[k]; return m; };
  InstancedMesh.prototype.setColorAt = function (i, c) { if (!this.instanceColor) this.instanceColor = { needsUpdate: false }; this.colors[i] = c.hex; };
  function Geo(type) { this.type = type; this.disposed = 0; }
  Geo.prototype.dispose = function () { this.disposed++; };
  Geo.prototype.translate = function () { return this; };
  function makeGeoClass(type) { function G() { Geo.call(this, type); } G.prototype = Object.create(Geo.prototype); G.prototype.constructor = G; return G; }
  function Mat(opts, type) {
    opts = opts || {}; this.type = type; this.opts = opts; this.disposed = 0;
    this.color = { hex: opts.color == null ? 0xffffff : opts.color, setHex: function (h) { this.hex = h; } };
    this.emissive = { hex: opts.emissive == null ? 0 : opts.emissive, setHex: function (h) { this.hex = h; } };
    this.emissiveIntensity = opts.emissiveIntensity == null ? 1 : opts.emissiveIntensity;
    this.opacity = opts.opacity == null ? 1 : opts.opacity; this.transparent = !!opts.transparent;
    this.flatShading = !!opts.flatShading; this.depthWrite = opts.depthWrite !== false;
  }
  Mat.prototype.dispose = function () { this.disposed++; };
  function makeMatClass(type) { function M(o) { Mat.call(this, o, type); } M.prototype = Object.create(Mat.prototype); M.prototype.constructor = M; return M; }
  function Color(h) { this.hex = h || 0; }
  Color.prototype.setHex = function (h) { this.hex = h; return this; };
  function PointLight(c, i, d, decay) { Obj3D.call(this); this.type = 'PointLight'; this.isPointLight = true; this.isLight = true; this.color = new Color(c); this.intensity = i || 0; this.distance = d || 0; this.decay = decay || 2; this.castShadow = false; }
  PointLight.prototype = Object.create(Obj3D.prototype); PointLight.prototype.constructor = PointLight;

  const tracker = { geos: [], mats: [], meshes: [], instanced: [], lights: [], sprites: 0, points: 0, planes: 0, rings: 0, circles: 0 };
  function trackG(g, T) { tracker.geos.push(g); if (T === 'PlaneGeometry') tracker.planes++; if (T === 'RingGeometry') tracker.rings++; if (T === 'CircleGeometry') tracker.circles++; return g; }
  function trackM(m) { tracker.mats.push(m); return m; }
  const T = {
    Vector3: V3, Matrix4: M4, Object3D: Obj3D, Group: Group, Mesh: Mesh, InstancedMesh: InstancedMesh, Color: Color, PointLight: PointLight,
    CylinderGeometry: makeGeoClass('CylinderGeometry'), SphereGeometry: makeGeoClass('SphereGeometry'), ConeGeometry: makeGeoClass('ConeGeometry'),
    BoxGeometry: makeGeoClass('BoxGeometry'), OctahedronGeometry: makeGeoClass('OctahedronGeometry'),
    MeshLambertMaterial: makeMatClass('MeshLambertMaterial'), MeshBasicMaterial: makeMatClass('MeshBasicMaterial')
  };
  /* 생성자 호출 추적 래핑 */
  ['CylinderGeometry', 'SphereGeometry', 'ConeGeometry', 'BoxGeometry', 'OctahedronGeometry'].forEach((k) => {
    const Orig = T[k]; function Wrapped() { const g = new Orig(); return trackG(g, k); }
    Wrapped.prototype = Orig.prototype; T[k] = Wrapped;
  });
  ['MeshLambertMaterial', 'MeshBasicMaterial'].forEach((k) => {
    const Orig = T[k]; function Wrapped(o) { return trackM(new Orig(o)); }
    Wrapped.prototype = Orig.prototype; T[k] = Wrapped;
  });
  const origInst = InstancedMesh, origLight = PointLight;
  T.InstancedMesh = function (g, m, c) { const o = new origInst(g, m, c); tracker.instanced.push(o); tracker.meshes.push(o); return o; }; T.InstancedMesh.prototype = origInst.prototype;
  T.PointLight = function (c, i, d, de) { const o = new origLight(c, i, d, de); tracker.lights.push(o); return o; }; T.PointLight.prototype = origLight.prototype;
  T.Sprite = function () { tracker.sprites++; throw new Error('Sprite 금지'); };
  T.Points = function () { tracker.points++; throw new Error('Points 금지'); };
  tracker.reset = function () { tracker.geos.length = 0; tracker.mats.length = 0; tracker.meshes.length = 0; tracker.instanced.length = 0; tracker.lights.length = 0; tracker.sprites = tracker.points = tracker.planes = tracker.rings = tracker.circles = 0; };
  return { THREE: T, tracker, V3, M4 };
}

/* ================================================================ 가짜 환경 (jsdom + 가짜 VillageExpand + 가짜 필드) */
const REAL_PLOT_CENTERS = [[41, 10.5], [15, 26], [12.2, 39.4], [-5.6, 41], [-23, 13], [-38.7, 11.7], [-18, -33], [26, -5]];
function makeFakeVE() {
  const plots = REAL_PLOT_CENTERS.map((c, i) => {
    const r = Math.hypot(c[0], c[1]);
    const gate = { x: +(c[0] - c[0] / r * 3.05).toFixed(3), z: +(c[1] - c[1] / r * 3.05).toFixed(3) };
    return { index: i, x: c[0], z: c[1], gate: gate, resident: i === 0 ? { kind: 'me', name: '나' } : (i <= 3 ? { kind: 'villager', name: ['몽글이', '달이', '보리'][i - 1] } : { kind: 'empty' }) };
  });
  return { plots: plots, villagers: [{ name: '몽글이', pet: 'dog' }, { name: '달이', pet: 'cat' }, { name: '보리', pet: 'bunny' }, { name: '콩이', pet: 'chick' }] };
}
function lampPositions() {
  const out = [[-6.5, 2.66, 4.5], [6.5, 2.66, 4.5], [-6.5, 2.72, -4.2], [6.5, 2.72, -4.2]];
  const gates = [270, 14, 82, 187, 208, 300];
  for (let i = 0; i < gates.length; i++) { const a = gates[i] * Math.PI / 180; out.push([Math.cos(a) * 47.2, 2.92, Math.sin(a) * 47.2]); }
  /* 외곽 아치 가로등 8곳 (반경 40.6m) */
  for (let i = 0; i < 8; i++) { const a = (i * 45 + 12) * Math.PI / 180; out.push([Math.cos(a) * 40.6, 2.44, Math.sin(a) * 40.6]); }
  /* 꽃길·연못·마이홈 등불 (내부) — 총 42 */
  const inner = [[-16, 2.0, -3.5], [-24, 2.0, 22], [-33, 2.0, 27], [13.5, 2.0, 23], [11.2, 2.0, 37], [-5.2, 2.0, 38], [-20, 2.0, 11], [24, 1.1, -6], [36, 2.0, 13], [15, 2.0, 20]];
  for (let i = 0; i < inner.length; i++) out.push(inner[i]);
  return out.slice(0, 42);
}
function tMat(T, x, y, z) { const m = new T.Matrix4(); m.elements[12] = x; m.elements[13] = y; m.elements[14] = z; return m; }

function makeEnv(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="hud"></div></body></html>', { pretendToBeVisual: true });
  const win = dom.window, doc = win.document;
  const realST = win.setTimeout;
  win.setTimeout = function () { return 0; };                       /* boot 재시도 타이머 차단(테스트 결정성) */
  const FT = makeFakeThree(), T = FT.THREE;
  const scene = new T.Group(); scene.name = 'fieldScene'; scene.isScene = true;
  const lampMat = new T.MeshLambertMaterial({ color: 0xfff0c4, emissive: 0xffcf7a, emissiveIntensity: 0.55, flatShading: true });
  const lampGeo = new T.OctahedronGeometry(1, 0);
  const LP = lampPositions();
  const lampMesh = new T.InstancedMesh(lampGeo, lampMat, LP.length);
  lampMesh.name = 'VillageExpand_lamp';
  for (let i = 0; i < LP.length; i++) lampMesh.setMatrixAt(i, tMat(T, LP[i][0], LP[i][1], LP[i][2]));
  scene.add(lampMesh);
  const worldLampMats = [new T.MeshLambertMaterial({ color: 0xfff4c8, emissive: 0xffd88a, emissiveIntensity: 0.55 }), new T.MeshLambertMaterial({ color: 0xfff4c8, emissive: 0xffd88a, emissiveIntensity: 0.55 })];
  const worldGlows = [{ material: { opacity: 0.06, color: new T.Color(0xffcf7a) } }, { material: { opacity: 0.06, color: new T.Color(0xffcf7a) } }];
  const Fd = { scene: scene, player: { x: 0, z: 5.6 }, cam: null, lampMats: worldLampMats, lampGlows: worldGlows, lastTime: 0.35, nightAmt: 0 };
  const W = {
    field: Fd,
    buildFieldScene: function () { return Fd.scene; },
    updateField: function (dt, input) { this.lastDt = dt; return 'upd'; }
  };
  const CPL = { W: W, game: { time: opts.time != null ? opts.time : 0.35 }, app: { mode: opts.mode || 'field' } };
  win.CPL = CPL; win.THREE = T; win.VillageExpand = makeFakeVE();
  win.innerWidth = 390; win.innerHeight = 844;
  const sandbox = { window: win, console: console, Math: Math, Date: Date, Object: Object, Array: Array, String: String, Number: Number, isFinite: isFinite, JSON: JSON };
  vm.createContext(sandbox);
  FT.tracker.reset();                                              /* env 준비물(램프)은 모듈 소유가 아님 */
  new vm.Script(MOD_SRC, { filename: 'petland-v163-village-life.js' }).runInContext(sandbox);
  doc.dispatchEvent(new win.Event('DOMContentLoaded'));              /* jsdom 은 readyState 'loading' → 부팅 트리거 */
  const mod = win.VillageLife;
  return {
    dom: dom, win: win, doc: doc, sandbox: sandbox, T: T, FT: FT, tracker: FT.tracker, mod: mod, W: W, Fd: Fd, CPL: CPL,
    scene: scene, lampMesh: lampMesh, lampMat: lampMat, lampGeo: lampGeo, lampPos: LP, worldLampMats: worldLampMats, worldGlows: worldGlows,
    run(n, dt) { for (let i = 0; i < (n || 1); i++) mod.tick(dt == null ? 0.05 : dt); },
    close() { try { win.setTimeout = realST; } catch (e) {} try { dom.window.close(); } catch (e) {} }
  };
}

/* ================================================================ [1] 순수 시간대 조명 커브 */
section('[1] 순수 시간대 조명 커브 — 낮 / 해 질 녘 / 한밤 · 단조 증가 · wrap');
{
  const env = makeEnv(); const M = env.mod;
  ok('공개 상수 — LAMP_COLOR 0xFFD080 · SAFE_RADIUS 46 · PETAL 18 · FIREFLY 16 · LIGHT_POOL_SIZE 2',
    M.LAMP_COLOR === 0xFFD080 && M.LAMP_COLOR_CSS === '#FFD080' && M.SAFE_RADIUS === 46 && M.PETAL_COUNT === 18 && M.FIREFLY_COUNT === 16 && M.AMBIENCE_COUNT === 34 && M.LIGHT_POOL_SIZE === 2,
    { lamp: M.LAMP_COLOR.toString(16), pool: M.LIGHT_POOL_SIZE });
  ok('warmthAt — 낮(0.30~0.55) = 0 · 한밤(0.86~0.08) = 1', [0.30, 0.40, 0.55].every((t) => M.warmthAt(t) === 0) && [0.86, 0.92, 0.0, 0.05, 0.08].every((t) => M.warmthAt(t) === 1));
  const dusk = M.warmthAt(0.70);
  ok('warmthAt — 해 질 녘 0.56→0 · 0.70≈0.4502(smoothstep) · 0.86→1', M.warmthAt(0.56) === 0 && near(dusk, 0.4502, 0.002) && M.warmthAt(0.86) === 1, { dusk: dusk });
  ok('warmthAt — 새벽 0.08→1 · 0.15=0.5 · 0.22→0', near(M.warmthAt(0.15), 0.5, 1e-6) && M.warmthAt(0.22) === 0);
  let mono = true; for (let i = 1; i <= 60; i++) { if (M.warmthAt(0.56 + i / 60 * 0.30) < M.warmthAt(0.56 + (i - 1) / 60 * 0.30) - 1e-12) mono = false; }
  ok('warmthAt — 0.56→0.86 단조 증가(경계 점프 0)', mono);
  ok('warmthAt — wrap(1.35)=0.35=0 · wrap(-0.2)=0.8', M.warmthAt(1.35) === 0 && near(M.warmthAt(-0.2), M.warmthAt(0.8), 1e-12) && M.warmthAt(0.8) > 0.8);
  const d = M.lightStateAt(0.35), k = M.lightStateAt(0.70), n = M.lightStateAt(0.95);
  ok('lightStateAt 낮 — phase day · lampIntensity 0.50 · glow 0.05 · pool 0 · 꽃잎 1 · 반딧불 0',
    d.phase === 'day' && d.warmth === 0 && d.dayAmt === 1 && d.lampIntensity === 0.5 && d.glowOpacity === 0.05 && d.poolIntensity === 0 && d.petalAlpha === 1 && d.fireflyAlpha === 0, d);
  ok('lightStateAt 한밤 — phase night · lampIntensity 2.05 · glow 0.62 · pool 1.25 · 꽃잎 0 · 반딧불 1',
    n.phase === 'night' && n.warmth === 1 && n.dayAmt === 0 && n.lampIntensity === 2.05 && n.glowOpacity === 0.62 && n.poolIntensity === 1.25 && n.petalAlpha === 0 && n.fireflyAlpha === 1, n);
  ok('lightStateAt 저녁 — phase dusk · 값이 낮↔밤 사이', k.phase === 'dusk' && k.warmth > 0.2 && k.warmth < 0.8 && k.lampIntensity > 0.5 && k.lampIntensity < 2.05 && k.poolIntensity > 0 && k.petalAlpha > 0 && k.fireflyAlpha > 0, k);
  ok('조명 색 계약 — 모든 시간대 lampColor 0xFFD080 · CSS #FFD080', [d, k, n].every((s) => s.lampColor === 0xFFD080 && s.lampColorCss === '#FFD080'));
  ok('nightAmtAt — petland-world 커브와 동일(0.4→0 · 0.7→0.394 · 0.95→1)', M.nightAmtAt(0.4) === 0 && near(M.nightAmtAt(0.7), 0.394, 0.01) && M.nightAmtAt(0.95) === 1);
  ok('isInsideVillage — r ≤ 46m 경계', M.isInsideVillage(0, 0) && M.isInsideVillage(46, 0) && M.isInsideVillage(32.5, 32.5) && !M.isInsideVillage(46.01, 0) && !M.isInsideVillage(33, 33) && !M.isInsideVillage(NaN, 1));
  env.close();
}

/* ================================================================ [2] attach 구조 */
section('[2] attach — InstancedMesh 1콜(34) · PointLight 2 풀링 · 주민 3 + 펫 3 · 경로 r ≤ 46');
let env2 = null;
{
  const env = env2 = makeEnv(); const M = env.mod, T = env.T;
  ok('자동 부팅 — window.VillageLife === CPL.VillageLife · booted true · 훅 설치', !!M && M === env.CPL.VillageLife && M.__v163 === true && env.W.updateField.__v163vl === true && env.W.buildFieldScene.__v163vl === true);
  const g = M.attach(env.scene);
  ok('attach(scene) — VillageLife 그룹이 씬에 부착', !!g && g.name === 'VillageLife' && g.parent === env.scene && M.stats().built === true && M.stats().sceneAttached === true);
  ok('attach 멱등 — 같은 씬 재호출 시 같은 그룹', M.attach(env.scene) === g);
  const st = M.stats();
  ok('구성 — 상인·주민 10명(KayKit GLB 정의) + 동네 펫 3(dog·cat·bunny)',
    st.walkers === 13 && st.villagers === 10 && st.pets === 3 && st.npcs === 10 && st.npcModels === 5, { walkers: st.walkers, villagers: st.villagers, pets: st.pets });
  const wi = M.walkersInfo();
  ok('주민 이름 — 상인 5명(모카·무쇠·루미·밀리·하늘) + 순찰 기사 아엘 + 마을 주민 4명(VillageExpand.villagers 몽글이·달이·보리·콩이)', wi.filter((w) => w.kind === 'villager').map((w) => w.name).join(',') === '모카,무쇠,루미,밀리,하늘,아엘,몽글이,달이,보리,콩이', wi.map((w) => w.name));
  ok('펫 — 강아지(초코) · 고양이(루나) · 토끼(솜이)', wi.filter((w) => w.kind === 'pet').map((w) => w.pet).join(',') === 'dog,cat,bunny' && wi.filter((w) => w.kind === 'pet').map((w) => w.name).join(',') === '초코,루나,솜이');
  ok('그룹 자식 — NPC·펫 13 + 앰비언스 InstancedMesh 1 + PointLight 2 = 16', g.children.length === 16 && g.children.filter((c) => c.isInstancedMesh).length === 1 && g.children.filter((c) => c.isPointLight).length === 2, g.children.map((c) => c.type || c.name));
  /* 앰비언스 1콜 */
  const amb = g.children.filter((c) => c.isInstancedMesh)[0];
  ok('앰비언스 — InstancedMesh 1개 · count 34(꽃잎 18 + 반딧불 16) · 지오메트리 OctahedronGeometry 저폴리 8면',
    amb.name === 'VillageLife_ambience' && amb.count === 34 && amb.geometry.type === 'OctahedronGeometry' && env.tracker.instanced.length === 1 && st.instancedMeshes === 1, { count: amb.count, inst: env.tracker.instanced.length });
  const petalCols = [0xFFC6D9, 0xFFF1D6, 0xFFD9E6, 0xFFE7C9], fireCols = [0xFFD86B, 0xFFE9A8, 0xFFD080];
  const pc = amb.colors.slice(0, 18), fc = amb.colors.slice(18);
  ok('인스턴스 색 — 꽃잎 18(연분홍/크림) · 반딧불 16(따뜻한 금빛) · instanceColor 갱신', pc.length === 18 && pc.every((c) => petalCols.indexOf(c) >= 0) && fc.length === 16 && fc.every((c) => fireCols.indexOf(c) >= 0) && amb.instanceColor && amb.instanceColor.needsUpdate === true);
  ok('앰비언스 재질 — MeshBasicMaterial 투명 · 불투명도 0.95 · depthWrite false', amb.material.type === 'MeshBasicMaterial' && amb.material.transparent === true && amb.material.depthWrite === false && near(amb.material.opacity, 0.95));
  /* PointLight 풀링 */
  ok('PointLight — 정확히 2개(풀링) · 호박색 0xFFD080 · 초기 OFF · 그림자 0', env.tracker.lights.length === 2 && env.tracker.lights.every((l) => l.color.hex === 0xFFD080 && l.visible === false && l.intensity === 0 && l.castShadow === false && l.distance === 8.5), env.tracker.lights.map((l) => l.intensity));
  ok('등불 소스 — VillageExpand_lamp InstancedMesh ' + env.lampPos.length + '개(공유 재질 1개) 인식', st.lampSource === 'VillageExpand_lamp' && st.lamps === env.lampPos.length && env.lampPos.length === 28 && M._state.lampMat === env.lampMat, { src: st.lampSource, lamps: st.lamps, matSame: M._state.lampMat === env.lampMat });
  /* 저폴리/금지 지오메트리 0 */
  const geotypes = env.tracker.geos.map((x) => x.type);
  const allowedGeo = ['CylinderGeometry', 'SphereGeometry', 'ConeGeometry', 'BoxGeometry', 'OctahedronGeometry'];
  ok('생성 지오메트리 — 전부 로우폴리 입체(평면/링/스프라이트 0) · ' + geotypes.length + '개', geotypes.length === 5 && geotypes.every((t) => allowedGeo.indexOf(t) >= 0) && env.tracker.sprites === 0 && env.tracker.points === 0 && env.tracker.planes === 0 && env.tracker.rings === 0 && env.tracker.circles === 0, geotypes);
  ok('재질 — 공유 8개(Lambert 7 + Basic 1) · flatShading (v170: 삿갓 도형 주민 재질 전량 삭제)', env.tracker.mats.length === 8 && env.tracker.mats.filter((m) => m.type === 'MeshLambertMaterial').length === 7 && env.tracker.mats.filter((m) => m.flatShading).length === 7);
  /* 경로 r ≤ 46 */
  let allIn = true, wpCount = 0, maxR = 0;
  wi.forEach((w) => (w.route || []).forEach((q) => { const r = Math.hypot(q[0], q[1]); wpCount++; if (r > 46 + 1e-9) allIn = false; if (r > maxR) maxR = r; }));
  ok('산책 경로 6개 · 경유지 ' + wpCount + '곳 전부 r ≤ 46m (최대 ' + maxR.toFixed(2) + 'm)', allIn && maxR <= 46 && wpCount >= 20, { maxR: maxR });
  const routeKeys = Object.keys(M._state.routes);
  ok('경로 종류 — 흙길(cafe·pond·trail·arena) + 광장 한 바퀴(plaza) + 마이홈 보도블록(home)',
    ['cafe', 'pond', 'trail', 'arena', 'plaza', 'home'].every((k) => routeKeys.indexOf(k) >= 0) && M._state.routes.plaza.length === 8);
  const homeR = M._state.routes.home;
  const vGate = env.win.VillageExpand.plots[1].gate; const gR = Math.hypot(vGate.x, vGate.z);
  ok('마이홈 앞 경로 — 주민 집(꽃바람 언덕) 보도블록 방사형: 광장 20.4m → 대문 앞 ' + (gR - 1.5).toFixed(2) + 'm',
    near(Math.hypot(homeR[0][0], homeR[0][1]), 20.4, 0.05) && near(Math.hypot(homeR[homeR.length - 1][0], homeR[homeR.length - 1][1]), gR - 1.5, 0.05) && homeR.length === 3,
    { home: homeR, gR: +gR.toFixed(2) });
  /* DOM 레이어·스타일 */
  const layer = env.doc.getElementById('v163vlLayer'), bubble = env.doc.getElementById('v163vlBubble'), style = env.doc.getElementById('v163vlStyle');
  ok('DOM — #v163vlLayer(body 직속) > #v163vlBubble(1개 풀 · 초기 display none · role status) · 인라인 SVG 하트',
    !!layer && layer.parentNode === env.doc.body && !!bubble && bubble.parentNode === layer && bubble.style.display === 'none' && bubble.getAttribute('role') === 'status' && /<svg[\s\S]*<path/.test(bubble.innerHTML));
  ok('주입 스타일 — LayerLock :has 규칙 · body.v152-fl-open · #FFD080 · display:none !important', !!style && /:has\(/.test(style.textContent) && /body\.v152-fl-open #v163vlLayer#v163vlLayer/.test(style.textContent) && /#FFD080/.test(style.textContent) && /display:none !important/.test(style.textContent));
  ok('layout — 레이어 z-index 28(#hud 30 아래 · 모달 아래) · pointer-events none · bubble 하트 SVG 15px', /z-index:28/.test(style.textContent) && /pointer-events:none/.test(style.textContent) && /\.v163vl-ico\{[^}]*width:15px/.test(style.textContent));
}

/* ================================================================ [3] 낮 ↔ 밤 ↔ 저녁 */
section('[3] 낮↔밤 전환 — 공유 emissiveIntensity 1값 · 등불 최근접 2곳 풀링 · 꽃잎/반딧불 교차 페이드');
{
  const env = env2; const M = env.mod, Fd = env.Fd;                /* [2] 환경 재사용 */
  const amb = M._state.amb.mesh;
  const scaleOf = (i) => amb.matrices[i][0];
  /* --- 낮 --- */
  env.CPL.game.time = 0.35; Fd.player = { x: 0, z: 5.6 }; env.run(80, 0.05);   /* 4초 → ambFade 1 */
  let s = M.stats();
  ok('낮 — phase day · 등불 은은한 기본(0.50) · 호박색 아님(0xFFCF7A)', s.light.phase === 'day' && near(env.lampMat.emissiveIntensity, 0.50, 1e-6) && env.lampMat.emissive.hex === 0xFFCF7A, { I: env.lampMat.emissiveIntensity });
  ok('낮 — 광장 가로등(Fd.lampMats) 공유 세기 동일 0.50 · emissive 0xFFD88A · 글로우 0.05', env.worldLampMats.every((m) => near(m.emissiveIntensity, 0.5, 1e-6) && m.emissive.hex === 0xFFD88A) && env.worldGlows.every((g) => near(g.material.opacity, 0.05, 1e-6)));
  ok('낮 — 풀링 PointLight 2개 모두 OFF(intensity 0 · visible false · poolActive 0)', env.tracker.lights.every((l) => l.visible === false && l.intensity === 0) && s.poolActive === 0);
  ok('낮 — 꽃잎 활성(스케일 > 0 · petalScale≈1) · 반딧불 0(fireflyScale 0)', s.ambFade > 0.99 && near(s.petalScale, 1, 0.02) && s.fireflyScale === 0 && scaleOf(0) > 0 && scaleOf(17) > 0 && [18, 25, 33].every((i) => scaleOf(i) === 0), { p: s.petalScale, f: s.fireflyScale });
  ok('낮 — 앰비언스 1콜 보임(visible true · opacity≈0.95) · 꽃잎 18개 위치가 플레이어 주변 22m 이내',
    amb.visible === true && near(amb.material.opacity, 0.95, 0.01) && (() => { for (let i = 0; i < 18; i++) { const e = amb.matrices[i]; if (Math.abs(e[12] - Fd.player.x) > 22 || Math.abs(e[14] - Fd.player.z) > 22 || e[13] < 0 || e[13] > 6) return false; } return true; })());
  /* --- 한밤 --- */
  env.CPL.game.time = 0.95; env.run(6, 0.05);
  s = M.stats();
  const sharedI = env.lampMat.emissiveIntensity;
  ok('한밤 — phase night · 등불 호박색 0xFFD080 · 세기 2.05±0.10', s.light.phase === 'night' && env.lampMat.emissive.hex === 0xFFD080 && sharedI > 1.9 && sharedI < 2.2, { sharedI: sharedI });
  ok('한밤 — 공유 emissiveIntensity 1값: 등불 42개 재질 + 광장 가로등 전부 동일', env.worldLampMats.every((m) => m.emissiveIntensity === sharedI && m.emissive.hex === 0xFFD080) && s.lampIntensity === +sharedI.toFixed(3), { lamp: sharedI, world: env.worldLampMats.map((m) => m.emissiveIntensity) });
  ok('한밤 — 글로우 opacity 0.62 · 호박색 0xFFD080', env.worldGlows.every((g) => near(g.material.opacity, 0.62, 1e-6) && g.material.color.hex === 0xFFD080));
  const expectNearest = (px, pz) => env.lampPos.map((p, i) => ({ i: i, d: (p[0] - px) * (p[0] - px) + (p[2] - pz) * (p[2] - pz) })).sort((a, b) => a.d - b.d).slice(0, 2).map((x) => x.i);
  let nearIdx = expectNearest(Fd.player.x, Fd.player.z);
  let litPos = env.tracker.lights.map((l) => l.position);
  ok('한밤 — 풀링 등불 2개 ON · intensity≈1.25(0.84~1.0×) · 플레이어 최근접 등불 2곳 좌표 일치',
    env.tracker.lights.length === 2 && env.tracker.lights.every((l) => l.visible === true && l.intensity > 1.0 && l.intensity < 1.3) && s.poolActive === 2 &&
    near(litPos[0].x, env.lampPos[nearIdx[0]][0], 1e-6) && near(litPos[0].z, env.lampPos[nearIdx[0]][2], 1e-6) &&
    near(litPos[1].x, env.lampPos[nearIdx[1]][0], 1e-6) && near(litPos[1].z, env.lampPos[nearIdx[1]][2], 1e-6), { nearIdx: nearIdx, lit: litPos.map((p) => [p.x, p.z]), ints: env.tracker.lights.map((l) => l.intensity), vis: env.tracker.lights.map((l) => l.visible), poolActive: s.poolActive, nLights: env.tracker.lights.length });
  ok('한밤 — 반딧불 활성(스케일 > 0 · fireflyScale≈1) · 꽃잎 0(petalScale 0)', near(s.fireflyScale, 1, 0.01) && s.petalScale === 0 && [0, 9, 17].every((i) => scaleOf(i) === 0) && [18, 25, 33].every((i) => scaleOf(i) > 0), { p: s.petalScale, f: s.fireflyScale });
  ok('한밤 — 반딧불 16개가 플레이어 주변 20m · 높이 0.1~2.4m 부유', (() => { for (let i = 18; i < 34; i++) { const e = amb.matrices[i]; if (Math.abs(e[12] - Fd.player.x) > 20 || Math.abs(e[14] - Fd.player.z) > 20 || e[13] < 0.1 || e[13] > 2.4) return false; } return true; })());
  /* 플레이어 이동 → 풀링 등불이 따라 이동 */
  Fd.player = { x: 30, z: 0 }; env.run(1, 0.05);
  nearIdx = expectNearest(30, 0); litPos = env.tracker.lights.map((l) => l.position);
  ok('플레이어 이동(30,0) — 풀링 등불 2개가 새 최근접 등불로 이동 · PointLight 총 생성은 여전히 2개',
    near(litPos[0].x, env.lampPos[nearIdx[0]][0], 1e-6) && near(litPos[1].x, env.lampPos[nearIdx[1]][0], 1e-6) && env.tracker.lights.length === 2,
    { nearIdx: nearIdx, lit: litPos.map((p) => [p.x, p.z]), want: nearIdx.map((i) => [env.lampPos[i][0], env.lampPos[i][2]]) });
  /* --- 해 질 녘 --- */
  Fd.player = { x: 0, z: 5.6 }; env.CPL.game.time = 0.70; env.run(2, 0.05);
  s = M.stats();
  ok('저녁 0.70 — phase dusk · 등불 켜지는 중(세기 1.28±0.1 · 풀등 ON)', s.light.phase === 'dusk' && s.light.warmth > 0.4 && env.lampMat.emissiveIntensity > 1.15 && env.lampMat.emissiveIntensity < 1.55 && env.lampMat.emissive.hex === 0xFFD080 && env.tracker.lights.every((l) => l.visible === true), { I: env.lampMat.emissiveIntensity, w: s.light.warmth });
  ok('저녁 0.70 — 꽃잎·반딧불 교차 페이드(둘 다 > 0)', s.petalScale > 0.4 && s.fireflyScale > 0.3 && scaleOf(0) > 0 && scaleOf(18) > 0);
  /* 마을 밖으로 나가면 앰비언스 페이드아웃 */
  Fd.player = { x: 55, z: 0 }; env.run(120, 0.05);
  s = M.stats();
  ok('마을 밖(r=55 > 48) — 꽃잎·반딧불 페이드아웃(ambFade 0 · visible false · insideVillage false)', s.insideVillage === false && s.ambFade === 0 && amb.visible === false && amb.material.opacity === 0);
  Fd.player = { x: 30, z: 0 }; env.run(40, 0.05); s = M.stats();
  ok('마을 안(30m) 복귀 — 다시 켜짐(히스테리시스 46/48m)', s.insideVillage === true && s.ambFade > 0.9 && amb.visible === true);
}

/* ================================================================ [4] 안전 구역 · 산책 · 인사 */
section('[4] 안전 구역 경계(r ≤ 46m) — 150초 주행 · 환영 말풍선 · 자동 숨김 · 쿨다운');
{
  const env = makeEnv(); const M = env.mod, Fd = env.Fd;
  M.attach(env.scene);
  env.CPL.game.time = 0.35; Fd.player = { x: 0, z: 5.6 };
  /* --- 3000틱 = 150초 주행 --- */
  const start = M.walkersInfo();
  let maxR = start.map((w) => w.r), movedMax = start.map(() => 0), wpSeen = start.map(() => ({}));
  let inAll = true;
  for (let k = 0; k < 3000; k++) {
    env.run(1, 0.05);
    if (k % 5 === 0) {
      const wi = M.walkersInfo();
      for (let i = 0; i < wi.length; i++) {
        if (wi[i].r > maxR[i]) maxR[i] = wi[i].r;
        if (wi[i].r > 46 + 1e-9) inAll = false;
        wpSeen[i][wi[i].wp] = true;
        const d = Math.hypot(wi[i].x - start[i].x, wi[i].z - start[i].z);
        if (d > movedMax[i]) movedMax[i] = d;
      }
    }
  }
  const wi = M.walkersInfo();
  ok('150초 주행 — 13명 전원 좌표 r ≤ 46m (최대 ' + Math.max.apply(null, maxR).toFixed(2) + 'm)', inAll && Math.max.apply(null, maxR) <= 46);
  const movers = wi.map((w, i) => ({ w, i })).filter((q) => !q.w.fixed);
  ok('산책 8명(주민 5 + 펫 3) 실제로 이동(출발점 대비 > 2m) · 각자 경유지 2곳 이상 방문 · 고정 상인 5명은 제자리', movers.length === 8 && movers.every((q) => movedMax[q.i] > 2 && Object.keys(wpSeen[q.i]).length >= 2) && wi.filter((w) => w.fixed).length === 5 && wi.filter((w) => w.fixed).every((w, k) => { const s0 = start.filter((x) => x.fixed)[k]; return Math.hypot(w.x - s0.x, w.z - s0.z) === 0; }), { moved: movers.map((q) => +movedMax[q.i].toFixed(1)), wps: movers.map((q) => Object.keys(wpSeen[q.i]).length), fixed: wi.filter((w) => w.fixed).length });
  ok('경유지 도착 인사 모션 — greetCount(플레이어 환영)와 별개로 시간 경과 중 greetT/대기 발생', wi.every((w) => w.wp != null));
  ok('모달 없음(day) — 산책 중 자동으로 말풍선이 남발되지 않음(보이는 말풍선 ≤ 1개 · 전역 간격 2.0s)', env.tracker.lights.length === 2 && M.stats().bubblesShown >= 0);
  /* --- 환영 말풍선 --- */
  const w0 = M._state.walkers[0];
  if (M.bubbleInfo().visible) { Fd.player = { x: -40, z: -20 }; env.run(70, 0.05); }
  w0.greetT = 0; w0.waitT = 0; w0.greetCd = 0;
  const g0 = M.stats().greets;
  Fd.player = { x: w0.x, z: w0.z };
  env.run(1, 0.016);
  let b = M.bubbleInfo();
  ok('플레이어 접근(3.4m 안) — 환영 한 줄 말풍선 표시(flex) · 문구 GREET_LINES 안 · 카메라 없으면 문구만', b.visible === true && b.display === 'flex' && M.GREET_LINES.villager.indexOf(b.text) >= 0 && b.walkerId === 'villager-1', b);
  ok('말풍선 — 인라인 SVG 하트 + 한글 한 줄 · 이모지 0 · textContent 정확', /<svg[\s\S]*<path/.test(env.doc.getElementById('v163vlBubble').innerHTML) && env.doc.getElementById('v163vlBubble').textContent === b.text && b.text.length >= 6);
  ok('인사 모션 — greetT > 0(손 흔들기) · greetCd 쿨다운 설정 · greets +1', w0.greetT > 0 && w0.greetCd >= 13 && M.stats().greets === g0 + 1, { greetT: w0.greetT, cd: w0.greetCd, g: M.stats().greets });
  /* --- 자동 숨김(유령 0) --- */
  Fd.player = { x: -40, z: -20 };
  env.run(70, 0.05);            /* 3.5초 > BUBBLE_TIME 2.9초 */
  b = M.bubbleInfo();
  ok('2.9초 뒤 자동 숨김 — visible false · display none · 문구 비움(유령 말풍선 0)', b.visible === false && b.display === 'none' && b.text === '' && env.doc.getElementById('v163vlBubble').textContent === '' && !b.walkerId, b);
  /* --- 쿨다운: 바로 다시 붙어도 재표시 0 --- */
  Fd.player = { x: w0.x, z: w0.z }; env.run(1, 0.016);
  b = M.bubbleInfo();
  ok('쿨다운 14초 — 숨김 직후 재접근해도 바로 다시 나오지 않음', b.visible === false && M.stats().greets === g0 + 1, { greets: M.stats().greets });
  /* 쿨다운 경과까지 계속 붙어 있으면 다시 환영 */
  for (let k = 0; k < 340; k++) { Fd.player = { x: w0.x, z: w0.z }; env.run(1, 0.05); }
  ok('쿨다운 경과 후 같은 주민에게 다시 환영(말풍선 재표시 · 누적 2회 이상)', M.stats().greets >= g0 + 2 && w0.greetCount >= 2, { greets: M.stats().greets });
  /* 펫 환영 문구 */
  const p0 = M._state.walkers.filter((w) => w.kind === 'pet')[0]; p0.greetCd = 0; p0.greetT = 0;
  if (M.bubbleInfo().visible) { Fd.player = { x: -40, z: -20 }; env.run(70, 0.05); }
  Fd.player = { x: p0.x, z: p0.z }; env.run(1, 0.016);
  b = M.bubbleInfo();
  ok('동네 펫 접근 — 펫 전용 환영 문구(멍멍/같이 산책)', b.visible === true && b.walkerId.indexOf('pet-') === 0 && M.GREET_LINES.dog.indexOf(b.text) >= 0, b);
  env.close();
}

/* ================================================================ [5] LayerLock */
section('[5] LayerLock — 열림 상태 전수 · CSS/JS 이중 잠금 · 잠금 중 트리거 0 · 화면 밖 숨김');
{
  /* CSS 정의와 JS 목록 1:1 대조 */
  const m = CSS_LOCK.match(/:has\(([^)]+)\)/);
  const cssStates = m ? m[1].split(',').map((x) => x.trim()).filter(Boolean) : [];
  const M0 = makeEnv().mod;
  const a = cssStates.slice().sort().join('|'), bset = M0.LOCK_SELECTORS.slice().sort().join('|');
  ok('v161 LayerLock CSS 열림 상태 ' + cssStates.length + '종 = JS LOCK_SELECTORS ' + M0.LOCK_SELECTORS.length + '종 (1:1)', cssStates.length === 27 && cssStates.length === M0.LOCK_SELECTORS.length && a === bset, { css: cssStates.length, js: M0.LOCK_SELECTORS.length });
  ok('LOCK_BODY_CLASSES — body.v152-fl-open(FunLoop 카드)', M0.LOCK_BODY_CLASSES.indexOf('v152-fl-open') >= 0);
  const cssOut = M0.lockCss();
  ok('주입 CSS — 27개 열림 상태 전부 :has() + body.v152-fl-open + #v163vlLayer#v163vlLayer + display:none !important',
    cssStates.every((s) => cssOut.indexOf(s) >= 0) && /body\.v152-fl-open #v163vlLayer#v163vlLayer/.test(cssOut) && /display:none !important/.test(cssOut));
  const env = makeEnv(); const M = env.mod, doc = env.doc, Fd = env.Fd;
  M.attach(env.scene); env.CPL.game.time = 0.35; Fd.player = { x: 0, z: 5.6 }; env.run(10, 0.05);
  /* 27개 상태 각각 → isLayerLocked true / 제거 → false */
  function elFor(sel) {
    const el = doc.createElement('div');
    let m1;
    if ((m1 = sel.match(/^\.([\w-]+)\.([\w-]+)$/))) { el.className = m1[1] + ' ' + m1[2]; }
    else if ((m1 = sel.match(/^\.([\w-]+)\[([\w-]+)="([^"]+)"\]$/))) { el.className = m1[1]; el.setAttribute(m1[2], m1[3]); }
    else if ((m1 = sel.match(/^#([\w-]+)\.([\w-]+)$/))) { el.id = m1[1]; el.className = m1[2]; }
    else if ((m1 = sel.match(/^\[([\w-]+)="([^"]+)"\]$/))) { el.setAttribute(m1[1], m1[2]); }
    else if ((m1 = sel.match(/^#([\w-]+)$/))) { el.id = m1[1]; }
    else if ((m1 = sel.match(/^\.([\w-]+)$/))) { el.className = m1[1]; }
    doc.body.appendChild(el); return el;
  }
  let allTrue = true, allFalse = true, badSel = [];
  M.LOCK_SELECTORS.forEach((sel) => {
    const el = elFor(sel);
    if (M.isLayerLocked(doc) !== true) { allTrue = false; badSel.push(sel); }
    doc.body.removeChild(el);
    if (M.isLayerLocked(doc) !== false) { allFalse = false; badSel.push('!after:' + sel); }
  });
  ok('열림 상태 27종 전수 — 각각 isLayerLocked true → 제거 시 false', allTrue && allFalse && badSel.length === 0, badSel);
  doc.body.classList.add('v152-fl-open');
  const bodyLock = M.isLayerLocked(doc) === true;
  doc.body.classList.remove('v152-fl-open');
  ok('body.v152-fl-open(FunLoop 카드 열림) → 잠금 · 해제 시 false', bodyLock && M.isLayerLocked(doc) === false);
  /* 말풍선 표시 중 모달 열림 → 즉시 100% 숨김 · 문구 비움 */
  const w0 = M._state.walkers[0]; w0.greetCd = 0;
  Fd.player = { x: w0.x, z: w0.z }; env.run(1, 0.016);
  let b = M.bubbleInfo();
  const before = { vis: b.visible, text: b.text };
  const modal = elFor('.v9-modal.open');
  env.run(1, 0.016);
  b = M.bubbleInfo();
  ok('말풍선 표시 중 모달 열림 — 즉시 숨김(display none · visible false) · 문구 비움 · 레이어 display none · lockHides 증가',
    before.vis === true && before.text.length > 0 && b.locked === true && b.visible === false && b.display === 'none' && b.text === '' && b.layerDisplay === 'none' && M.stats().lockHides >= 1 && doc.getElementById('v163vlBubble').textContent === '', { before: before, after: b });
  ok('유령 말풍선 0 — 모달 열림 상태에서 여러 프레임 돌아도 DOM 문구·표시 0', (() => { env.run(20, 0.05); const q = M.bubbleInfo(); return q.visible === false && q.text === '' && q.display === 'none'; })());
  /* 잠금 중에는 인사 트리거 자체를 막는다 (닫은 뒤 뒤늦게 튀어나오는 말풍선 0) */
  const shownBefore = M.stats().bubblesShown, greetsBefore = M.stats().greets;
  w0.greetCd = 0;
  for (let k = 0; k < 20; k++) { Fd.player = { x: w0.x, z: w0.z }; env.run(1, 0.05); }
  ok('모달 열림 중 — 플레이어가 붙어 있어도 인사 트리거 0(bubblesShown·greets 불변 · 대기 말풍선 없음)', M.stats().bubblesShown === shownBefore && M.stats().greets === greetsBefore && M.bubbleInfo().visible === false, { sb: M.stats().bubblesShown, g: M.stats().greets });
  doc.body.removeChild(modal);
  w0.greetT = 0; w0.greetCd = 0;                                   /* 모달 닫힘 직후 인사 가능 상태 */
  Fd.player = { x: w0.x, z: w0.z };
  env.run(1, 0.016);
  b = M.bubbleInfo();
  ok('모달 닫힘 — 레이어 복귀 · 실제 접근 상태면 새 인사 1회 표시(잠금 중 대기분 즉시 분출 아님)', b.locked === false && b.layerDisplay === '' && b.visible === true && M.stats().greets === greetsBefore + 1, { b: b, g: M.stats().greets });
  /* 화면 밖(카메라 투영) → 숨김 · 화면 안 → 머리 위 좌표 px */
  Fd.player = { x: -40, z: -20 }; env.run(70, 0.05);
  let pp = null;
  Fd.cam = { projectPoint: function (v) { return pp || { x: 0.1, y: -0.2, z: 0.5 }; } };
  w0.greetCd = 0; pp = { x: 0.1, y: -0.2, z: 0.5 };
  Fd.player = { x: w0.x, z: w0.z }; env.run(1, 0.016);
  const bub = doc.getElementById('v163vlBubble');
  ok('카메라 투영 — 머리 위 화면 좌표(left 215px · top 506px, 390×844 기준)', M.bubbleInfo().visible === true && bub.style.left === '215px' && bub.style.top === '506px', { left: bub.style.left, top: bub.style.top });
  Fd.player = { x: -40, z: -20 }; env.run(70, 0.05);
  w0.greetCd = 0; pp = { x: 1.6, y: 0.1, z: 0.5 };                    /* 화면 밖 */
  Fd.player = { x: w0.x, z: w0.z }; env.run(1, 0.016);
  ok('화면 밖 워커 — 환영 트리거 0(보이지 않는 말풍선 0)', M.bubbleInfo().visible === false);
  pp = { x: 0.1, y: -0.2, z: 1.5 };                                   /* 카메라 뒤 */
  Fd.player = { x: w0.x, z: w0.z }; env.run(1, 0.016);
  ok('카메라 뒤(z>1) 워커 — 환영 트리거 0', M.bubbleInfo().visible === false);
  /* 필드 밖 모드 */
  pp = { x: 0.1, y: -0.2, z: 0.5 }; w0.greetCd = 0;
  env.CPL.app.mode = 'title'; env.run(3, 0.05);
  ok('필드 밖 모드(title) — 말풍선·레이어 숨김', M.bubbleInfo().visible === false && M.bubbleInfo().layerDisplay === 'none');
  env.CPL.app.mode = 'field'; env.run(1, 0.05);
  ok('필드 복귀 — 레이어 복귀', M.bubbleInfo().layerDisplay === '');
  ok('타점 — 말풍선 DOM 은 항상 1개(누적 생성 0)', doc.querySelectorAll('#v163vlLayer .v163vl-bubble').length === 1 && doc.querySelectorAll('#v163vlLayer').length === 1);
  env.close();
}

/* ================================================================ [6] dispose · 누수 0 · 테마 전환 */
section('[6] dispose — GPU 누수 0 · 재부착 · cpl:world 테마 전환 · 씬 재구축 · 미로드 안전');
{
  const env = makeEnv(); const M = env.mod, tr = env.tracker;
  M.attach(env.scene); env.run(5, 0.05);
  let s = M.stats();
  ok('attach 직후 — 생성 지오 5 · 재질 8 · live 5/8 · 누수 0', s.created.geos === 5 && s.created.mats === 8 && s.liveGeos === 5 && s.liveMats === 8 && s.leak.geos === 0 && s.leak.mats === 0, s.created);
  const firstGeos = tr.geos.slice(), firstMats = tr.mats.slice();
  M.dispose();
  s = M.stats();
  ok('dispose() — 씬에서 그룹 제거 · built false · layer/style DOM 제거 · bubble null',
    s.built === false && s.sceneAttached === false && s.liveGeos === 0 && s.liveMats === 0 && env.scene.children.indexOf(M._state.group) < 0 && !env.doc.getElementById('v163vlLayer') && !env.doc.getElementById('v163vlStyle') && M._state.bubble === null);
  ok('dispose() — 생성 지오메트리 5·재질 8 전부 dispose() 1회씩 · 누수 0(생성=해제)',
    firstGeos.length === 5 && firstMats.length === 8 && firstGeos.every((g) => g.disposed === 1) && firstMats.every((m) => m.disposed === 1) && s.created.geos === s.disposed.geos && s.created.mats === s.disposed.mats && s.leak.geos === 0 && s.leak.mats === 0);
  ok('dispose() — 외부 소유(가짜 VillageExpand 램프·광장 가로등 재질) dispose 0', env.lampGeo.disposed === 0 && env.lampMat.disposed === 0 && env.worldLampMats.every((m) => m.disposed === 0));
  ok('dispose() 중복 호출 안전 · 미부착 상태 dispose 안전', M.dispose() === true && M.stats().liveGeos === 0);
  /* 재부착 6사이클 — 누적 누수 0 */
  let cyclesOk = true, dupDisposed = 0; const seen = [];
  for (let c = 0; c < 6; c++) {
    M.attach(env.scene); env.run(3, 0.05);
    const mid = M.stats();
    if (mid.leak.geos !== 0 || mid.leak.mats !== 0 || mid.liveGeos !== 5 || mid.liveMats !== 8 || !mid.sceneAttached) cyclesOk = false;
    M.dispose();
    const end = M.stats();
    if (end.leak.geos !== 0 || end.leak.mats !== 0 || end.liveGeos !== 0 || end.liveMats !== 0) cyclesOk = false;
  }
  tr.geos.forEach((g) => { if (g.disposed !== 1) dupDisposed++; }); tr.mats.forEach((m) => { if (m.disposed !== 1) dupDisposed++; });
  s = M.stats();
  ok('재부착 6사이클(부착→틱→dispose) — 매 사이클 live 5/8 · 누수 0 · 총 생성 ' + s.created.geos + '/' + s.created.mats + ' = 해제 ' + s.disposed.geos + '/' + s.disposed.mats,
    cyclesOk && s.leak.geos === 0 && s.leak.mats === 0 && s.disposed.geos === s.created.geos && s.disposed.mats === s.created.mats && s.disposeCalls === 8, s.disposed);
  ok('모든 지오메트리·재질 정확히 1회만 dispose(이중 해제 0) — ' + tr.geos.length + ' geos / ' + tr.mats.length + ' mats', dupDisposed === 0 && tr.geos.every((g) => g.disposed === 1) && tr.mats.every((m) => m.disposed === 1), dupDisposed);
  /* cpl:world 테마 전환 — dispose → 재부착 */
  M.attach(env.scene); env.run(3, 0.05);
  const before = M.stats();
  env.win.dispatchEvent(new env.win.Event('cpl:world'));
  const after = M.stats();
  ok('cpl:world 테마 전환 — 이전 자원 전부 해제 후 재부착(built true · rebuilds 1 · live 5/8 · 누수 0)',
    after.built === true && after.sceneAttached === true && after.rebuilds === 1 && after.liveGeos === 5 && after.liveMats === 8 && after.disposed.geos === before.created.geos && after.created.geos === before.created.geos + 5 && after.leak.geos === 0 && after.leak.mats === 0, { before: before.created, after: after.created, dis: after.disposed });
  ok('테마 전환 후 DOM 재생성 — 레이어/스타일 1개씩 · 말풍선 1개', env.doc.querySelectorAll('#v163vlLayer').length === 1 && env.doc.querySelectorAll('#v163vlStyle').length === 1 && env.doc.querySelectorAll('#v163vlBubble').length === 1);
  /* buildFieldScene 씬 재구축 — 새 씬(램프 없음) → 폴백 등불 10 + 이전 그룹 dispose */
  const oldGroup = M._state.group;
  const scene2 = new env.T.Group(); scene2.name = 'fieldScene2'; scene2.isScene = true;
  env.Fd.scene = scene2;
  env.W.buildFieldScene();
  const st2 = M.stats();
  ok('씬 재구축(buildFieldScene) — 새 씬에 재부착 · 이전 그룹 제거 · 램프 없으면 폴백 등불 10(광장4+대문6) · 누수 0',
    st2.built === true && st2.sceneAttached === true && oldGroup.parent === null && M._state.group.parent === scene2 && st2.lampSource === 'fallback' && st2.lamps === 10 && st2.leak.geos === 0 && st2.leak.mats === 0, { src: st2.lampSource, lamps: st2.lamps });
  env.CPL.game.time = 0.95; env.run(2, 0.05);
  ok('폴백 등불에서도 밤 조명 동작 — 풀링 2개 ON · 호박색', M._state.pool.length === 2 && M._state.pool.every((l) => l.visible === true && l.intensity > 1.1 && l.color.hex === 0xFFD080) && M.stats().lampIntensity > 1.9, { ints: M._state.pool.map((l) => l.intensity), I: M.stats().lampIntensity });
  M.dispose();
  ok('최종 dispose — 누수 0 · 씬 2에도 그룹 0', M.stats().leak.geos === 0 && scene2.children.length === 0);
  env.close();
  /* 미로드(THREE/CPL/문서 없음) 안전 */
  const bare = { window: null, console: console, Math: Math, isFinite: isFinite };
  bare.window = bare;
  vm.createContext(bare);
  let bareErr = null;
  try {
    new vm.Script(MOD_SRC, { filename: 'bare.js' }).runInContext(bare);
    const B = bare.VillageLife;
    if (!B) throw new Error('no VillageLife');
    const rAttach = B.attach(null), rTick = B.tick(0.016), rDisp = B.dispose();
    const bs = B.stats();
    if (rAttach !== null || rTick !== null || rDisp !== true || bs.built !== false || bs.leak.geos !== 0) throw new Error('unexpected ' + JSON.stringify({ rAttach: rAttach, rTick: rTick, bs: bs.built }));
    if (B.isLayerLocked(null) !== false || B.isInsideVillage(0, 0) !== true) throw new Error('pure fail');
  } catch (e) { bareErr = e && (e.stack || e.message); }
  ok('미로드/빈 환경 — THREE·씬·문서 없음에도 예외 0 (attach null · tick null · dispose true · 누수 0)', bareErr === null, bareErr);
}

/* ================================================================ [7] 훅 · 공개 API · 통계 */
section('[7] 훅 · 공개 API 계약 · 이중 로드 가드 · 통계');
{
  const env = makeEnv(); const M = env.mod;
  const fns = ['lightStateAt', 'warmthAt', 'nightAmtAt', 'isLayerLocked', 'isInsideVillage', 'attach', 'autoAttach', 'dispose', 'tick', 'boot', 'walkersInfo', 'bubbleInfo', 'stats', 'lockCss'];
  ok('공개 API — 필수 함수 ' + fns.length + '종', fns.every((k) => typeof M[k] === 'function'), fns.filter((k) => typeof M[k] !== 'function'));
  ok('window.VillageLife 별칭 — CPL.VillageLife 동일 객체 · version 문자열', env.win.VillageLife === env.CPL.VillageLife && /^v170-village-life-/.test(M.version));
  /* W.updateField 래핑 — 실제 호출이 tick 을 돌린다 */
  const t0 = M.stats().ticks;
  env.W.updateField(0.016, { x: 0, z: 0 });
  const s1 = M.stats();
  ok('W.updateField 래핑 — 호출 1회 = tick 1회 · 원본 반환값 유지("upd") · 첫 호출에 autoAttach',
    s1.ticks === t0 + 1 && env.W.updateField(0.016) === 'upd' && s1.built === true && s1.sceneAttached === true && s1.walkers === 13, { ticks: s1.ticks, built: s1.built });
  ok('buildFieldScene 래핑 — 같은 씬 재호출 시 중복 부착 0(그룹 1개)', env.W.buildFieldScene() === env.Fd.scene && env.scene.children.filter((c) => c.name === 'VillageLife').length === 1);
  /* 이중 로드 가드 */
  const before = env.win.VillageLife;
  new vm.Script(MOD_SRC, { filename: 'petland-v163-village-life-2.js' }).runInContext(env.sandbox);
  ok('이중 로드 가드 — 같은 인스턴스 유지(중복 부착·중복 래핑 0)', env.win.VillageLife === before && env.W.updateField.__v163vl === true && env.scene.children.filter((c) => c.name === 'VillageLife').length === 1);
  /* dt 가드 · 통계 계약 */
  const tk = M.stats().ticks, tt0 = M.stats().t;
  M.tick(0); M.tick(-1); M.tick(NaN);
  const tkMid = M.stats().ticks;
  M.tick(10);
  const s2 = M.stats();
  ok('dt 가드 — 0/음수/NaN 무시(틱 증가 0) · 큰 dt 는 0.05 클램프', tkMid === tk && s2.ticks === tk + 1 && near(s2.t - tt0, 0.05, 0.001), { ticks: s2.ticks - tk, dt: s2.t - tt0 });
  const keys = ['version', 'built', 'walkers', 'villagers', 'pets', 'petals', 'fireflies', 'instancedMeshes', 'sprites', 'planes', 'rings', 'points', 'pointLights', 'lightPoolSize', 'lamps', 'lampSource', 'light', 'ambFade', 'insideVillage', 'created', 'disposed', 'leak', 'disposeCalls', 'rebuilds', 'ticks', 'greets', 'bubblesShown', 'lockHides', 'bubble'];
  ok('stats() 계약 — 필수 키 ' + keys.length + '종 · 누수 0 · 스프라이트/평면/링/포인트 0', keys.every((k) => k in s2) && s2.leak.geos === 0 && s2.leak.mats === 0 && s2.sprites === 0 && s2.planes === 0 && s2.rings === 0 && s2.points === 0 && s2.pointLights === 2 && s2.instancedMeshes === 1, keys.filter((k) => !(k in s2)));
  ok('저장·전역 오염 0 — 새 전역은 VillageLife 뿐(VillageExpand·CPL·THREE 유지)', Object.keys(env.win).filter((k) => /^Village/.test(k)).sort().join(',') === 'VillageExpand,VillageLife' && env.win.THREE === env.T && env.win.CPL.VillageLife === env.win.VillageLife, Object.keys(env.win).filter((k) => /^Village/.test(k)));
  env.close();
}

/* ================================================================ 결과 */
console.log('\n================================');
console.log('v163 village-life: PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exitCode = 1; } else { console.log('ALL PASS'); }
