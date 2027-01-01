/* 🧭 v155 병렬 2 — WorldHub · KayKitWorlds · Wardrobe 3D 실전 연동 점검 + Node 보강
   실행: node tests/v155-world-audit.test.js   (Node + jsdom · Chromium 0 · 네트워크 0)

   [0] 문법·보존 — node --check 4파일 · SAVE_KEY/SAVE_VERSION 불변 · 세 모듈 localStorage 직접 접근 0
   [1] KayKitCatalog ↔ Wardrobe 브리지 — 옷장 아이템({slot,id,file,path}, key 없음)을 그대로 loadModel(item) 로
       넘겨도 카탈로그 항목으로 해석(캐시 공유 1회 요청) · 카탈로그 미로드 시 file 폴백 · 잘못된 객체 reject ·
       27종 전부 실제 파일·의존(.bin)·텍스처 존재 + URL = assets/models/kaykit/<file>
   [2] KayKitWorlds 새로고침 복원 — D.load 로 저장 테마(worldHub.theme='forest')가 살아난 뒤 첫 buildFieldScene 에서
       currentThemeId('plaza')라도 gameTheme() 을 이어받아 forest 3D 소품을 새 scene 에 재적용 · plaza 저장이면 미적용
   [3] 실제 모듈 종단간(jsdom) — petland-data + catalog + world-hub + kaykit-worlds + wardrobe 를 index.html 순서로 부팅:
       WorldHub.enterWorld('forest'/'medieval'/'city') → cpl:world 실제 발화 → KayKitWorlds 가 실존 GLTF 경로만으로
       24개 소품을 씬에 부착(없는 파일 0) · 저장(localStorage worldHub.theme) · Wardrobe 장착 → 저장 → 재부팅 D.load +
       buildFieldScene → forest 3D 복원 + 장착 복원 + body 속성 복원 · 다시 plaza → 그룹/솔리드 0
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
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const CATALOG = JSON.parse(read('assets/models/kaykit/catalog.json'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 500)); }
}
const tick = (ms) => new Promise(r => setTimeout(r, ms == null ? 2 : ms));
const settle = async (n) => { for (let i = 0; i < (n || 16); i++) await tick(3); };

/* ================================================================ [0] 문법·보존 */
console.log('\n[0] 문법·보존');
{
  const files = ['js/petland-v153-kaykit-catalog.js', 'js/petland-v153-world-hub.js', 'js/petland-v153-kaykit-worlds.js', 'tests/v155-world-audit.test.js'];
  let syn = true, err = '';
  for (const f of files) {
    const r = spawnSync(process.execPath, ['--check', P(f)], { encoding: 'utf8' });
    if (r.status !== 0) { syn = false; err = f + ': ' + String(r.stderr || '').slice(0, 200); }
  }
  ok('node --check — 카탈로그·월드허브·KayKitWorlds·신규 테스트', syn, err);
  const core = read('js/petland-v96-core.js'), data = read('js/petland-data.js');
  ok("SAVE_KEY 불변 — cube-pet-land-v37-save", /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(core) && /D\.SAVE_KEY = 'cube-pet-land-v24-save';/.test(data));
  ok('SAVE_VERSION 불변 — 37 / 24', /D\.SAVE_VERSION = 37;/.test(core) && /D\.SAVE_VERSION = 24;/.test(data));
  const cat = read('js/petland-v153-kaykit-catalog.js'), kw = read('js/petland-v153-kaykit-worlds.js'), wh = read('js/petland-v153-world-hub.js');
  ok('세 모듈 localStorage 직접 접근 0', !/localStorage/.test(cat) && !/localStorage/.test(kw) && !/localStorage/.test(wh));
  ok('index.html 로드 순서 — catalog → world-hub → kaykit-worlds → wardrobe (전부 ?v=163)',
    ['js/petland-v153-kaykit-catalog.js?v=163', 'js/petland-v153-world-hub.js?v=163', 'js/petland-v153-kaykit-worlds.js?v=163', 'js/petland-v153-wardrobe.js?v=163']
      .map(s => read('index.html').indexOf(s)).every((i, k, a) => i > 0 && (k === 0 || i > a[k - 1])));
  ok('world-hub 의 옷장 버튼 → Wardrobe.open 연결 존재', /#v153WhWardrobe/.test(wh) && /wd\.open\(\)/.test(wh));
}

/* ================================================================ 공용 가짜 THREE · fetch */
function makeThree(log, missing) {
  function vec(v) { return { x: v || 0, y: 0, z: 0, set() {}, setScalar() {} }; }
  class Node {
    constructor(t) { this.type = t || 'Object3D'; this.children = []; this.parent = null; this.position = vec(); this.rotation = { x: 0, y: 0, z: 0 }; this.scale = { x: 1, y: 1, z: 1, setScalar() {} }; this.userData = {}; this.visible = true; this.name = ''; }
    add(c) { if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); return this; }
    remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); if (c) c.parent = null; return this; }
    traverse(f) { f(this); this.children.slice().forEach(c => c.traverse(f)); }
    clone() { const c = new this.constructor(); c.name = this.name; this.children.forEach(ch => c.add(ch.clone())); return c; }
  }
  class Group extends Node { constructor() { super('Group'); } }
  class Mesh extends Node { constructor(g, m) { super('Mesh'); this.isMesh = true; this.geometry = g; this.material = m; } }
  const T = { Group, Object3D: Node, Mesh };
  T.GLTFLoader = function GLTFLoader() {};
  T.GLTFLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    const file = String(url).split('?')[0];
    (log || []).push(file);
    if (!fs.existsSync(P(file))) { (missing || []).push(file); setTimeout(() => onError(new Error('404 ' + file)), 0); return; }
    setTimeout(() => {
      const root = new Group(); root.name = 'scene:' + file;
      const mesh = new Mesh({ dispose() {} }, { dispose() {} }); mesh.name = 'mesh:' + path.basename(file); root.add(mesh);
      onLoad({ scene: root, animations: [] });
    }, 0);
  };
  return T;
}

/* ================================================================ [1] KayKitCatalog ↔ Wardrobe 브리지 */
console.log('\n[1] KayKitCatalog — 옷장 아이템 loadModel 브리지');
async function catalogSandbox(opts) {
  opts = opts || {};
  const calls = [];
  const T = makeThree(calls, []);
  const sb = { console: console, Promise: Promise, setTimeout: setTimeout, THREE: T };
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  new vm.Script(read('js/petland-v153-kaykit-catalog.js'), { filename: 'petland-v153-kaykit-catalog.js' }).runInContext(sb);
  const K = sb.KayKitCatalog;
  if (opts.withCatalog !== false) K.setCatalog(JSON.parse(JSON.stringify(CATALOG)));
  return { K, calls };
}
(async () => {
  const { K, calls } = await catalogSandbox();
  const item = { slot: 'weapon', id: 'sword_1handed', name: '한손 검', en: 'Sword 1handed', emoji: '🗡️', file: 'adventurers/sword_1handed.gltf', path: 'assets/models/kaykit/adventurers/sword_1handed.gltf', tags: ['weapon', '1h'] };
  const p1 = K.loadModel(item);
  const p2 = K.loadModel('adventurers', 'sword_1handed');
  const g1 = await p1;
  ok('옷장 아이템(key 없음) → 카탈로그 항목으로 해석 · 같은 Promise(캐시 공유 · 요청 1회)', p1 === p2 && calls.length === 1, { same: p1 === p2, calls });
  ok('URL = assets/models/kaykit/adventurers/sword_1handed.gltf', calls[0] === 'assets/models/kaykit/adventurers/sword_1handed.gltf' && g1.scene.name === 'scene:' + calls[0], calls[0]);
  const p3 = K.loadModel({ slot: 'shield', id: 'shield_round', file: 'adventurers/shield_round.gltf' });
  const g3 = await p3;
  ok('slot/shield 아이템도 동일 경로', calls[1] === 'assets/models/kaykit/adventurers/shield_round.gltf' && !!g3.scene);
  let e1 = null; try { await K.loadModel({}); } catch (e) { e1 = e; }
  ok('빈 객체 {} → reject(unknown model)', !!e1 && /unknown model/.test(e1.message), e1 && e1.message);
  let e2 = null; try { await K.loadModel({ id: 'no_such_zzz' }); } catch (e) { e2 = e; }
  ok('카탈로그에 없는 id(파일 없음) → reject(unknown model)', !!e2 && /unknown model/.test(e2.message), e2 && e2.message);
  let e3 = null; try { await K.loadModel('forest', 'nope'); } catch (e) { e3 = e; }
  ok('미지 모델 문자열 인자 → reject(unknown model)', !!e3 && /unknown model/.test(e3.message));
  /* 카탈로그 미로드 + file 있는 객체 → file 폴백 로드 */
  const bare = await catalogSandbox({ withCatalog: false });
  const g4 = await bare.K.loadModel(item);
  ok('카탈로그 미로드여도 file 있는 옷장 아이템 → file 폴백 로드', !!g4 && bare.calls[0] === 'assets/models/kaykit/adventurers/sword_1handed.gltf', bare.calls[0]);
  /* 27종 전부 실존 파일 + URL */
  const pack = CATALOG.packs.adventurers.models.filter(m => m.category !== 'character');
  let bad = [], n = 0;
  for (const m of pack) {
    const r = await K.loadModel({ slot: m.category, id: m.id, file: m.file });
    if (!r || !r.scene) bad.push(m.id);
    if (!fs.existsSync(P('assets/models/kaykit/' + m.file))) bad.push('MISSING ' + m.file);
    for (const d of (m.deps || [])) if (!fs.existsSync(P('assets/models/kaykit/' + d.file))) bad.push('MISSING ' + d.file);
    if (m.texture && !fs.existsSync(P('assets/models/kaykit/' + m.texture))) bad.push('MISSING ' + m.texture);
    n++;
  }
  ok('Adventurers 무기·방패·액세서리 ' + n + '종 — 전부 로드 성공 · 실존 파일/의존/텍스처', n === 27 && bad.length === 0, bad);
  ok('27종 로드 요청 URL 전부 assets/models/kaykit/adventurers/…', calls.filter(u => /adventurers\//.test(u)).length >= 27 && calls.every(u => !/undefined/.test(u)));

  /* ================================================================ [2] KayKitWorlds 새로고침 복원 (vm) */
  console.log('\n[2] KayKitWorlds — 저장 테마 이어받기 (buildFieldScene 훅)');
  function kwSandbox(theme) {
    const listeners = {};
    const D = { game: { worldHub: { theme: theme, lastWorld: theme } } };
    const sb = { console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, Promise: Promise };
    sb.window = sb; sb.globalThis = sb;
    sb.CPL = D;
    sb.THREE = makeThree([], []);
    let calls = { loadTheme: [] };
    sb.KayKitCatalog = {
      isReady: () => true,
      loadTheme: (t) => {
        calls.loadTheme.push(t);
        const themeObj = CATALOG.themes[t];
        const models = themeObj.featured.map(id => {
          const m = CATALOG.packs[themeObj.pack].models.find(x => x.id === id);
          return { key: themeObj.pack + '/' + id, pack: themeObj.pack, id, file: m.file, size: m.size || null, gltf: { scene: new sb.THREE.Group() } };
        });
        return Promise.resolve({ theme: t, models: models, failed: [] });
      },
      loadModel: () => Promise.resolve({ scene: new sb.THREE.Group() })
    };
    sb.addEventListener = function (t, fn) { (listeners[t] = listeners[t] || []).push(fn); };
    let scene = new sb.THREE.Group(); scene.name = 'field-0';
    const W = { field: { scene: scene, solids: [], occluders: [] }, buildFieldScene: function () { const sc = new sb.THREE.Group(); sc.name = 'field-' + ((W._n = (W._n || 0) + 1)); scene = sc; D.W.field.scene = sc; D.W.field.solids = []; D.W.field.occluders = []; return 'built'; } };
    D.W = W;
    D.WorldHub = { getTheme: () => theme };
    vm.createContext(sb);
    new vm.Script(read('js/petland-v153-kaykit-worlds.js'), { filename: 'petland-v153-kaykit-worlds.js' }).runInContext(sb);
    return { sb, D, K: sb.KayKitWorlds, W, calls };
  }
  {
    const s = kwSandbox('forest');
    ok('hookFieldBuild 설치', s.K.hookFieldBuild() === true && s.W.buildFieldScene.__v153kwHooked === true);
    s.W.buildFieldScene();
    await settle();
    ok('저장 테마 forest — currentThemeId 가 plaza 여도 첫 buildFieldScene 에서 3D 복원(29개 = 근경 5 + 외곽 24 · 새 씬 부착)',
      s.K.currentTheme() === 'forest' && s.K.placedList().length === 29 && s.K.getGroup().parent === s.D.W.field.scene && s.D.W.field.scene.children.length === 1,
      { theme: s.K.currentTheme(), placed: s.K.placedList().length });
    ok('loadTheme("forest") 1회 호출', s.calls.loadTheme.join(',') === 'forest', s.calls.loadTheme);
    /* 같은 테마에서 씬 재구성 → 새 씬에 다시 적용 */
    s.W.buildFieldScene();
    await settle();
    ok('씬 재구성 후 — 이전 그룹 정리 · 새 씬에 정확히 1그룹 29개 · 솔리드 29', s.K.currentTheme() === 'forest' && s.D.W.field.scene.children.length === 1 && s.K.placedList().length === 29 && s.D.W.field.solids.filter(x => x.v153).length === 29);
    const s2 = kwSandbox('plaza');
    s2.K.hookFieldBuild();
    s2.W.buildFieldScene();
    await settle();
    ok('저장 테마 plaza — buildFieldScene 훅이 3D 월드를 만들지 않음', s2.K.currentTheme() === 'plaza' && s2.K.placedList().length === 0 && s2.D.W.field.scene.children.length === 0);
    /* plaza 로 명시 선택된 뒤에는 forest 로 되살아나지 않는다(WorldHub 가 저장 테마를 갱신) */
    s2.D.game.worldHub.theme = 'plaza';
    s2.W.buildFieldScene();
    await settle();
    ok('plaza 선택 유지 — 재구성해도 소품 0', s2.K.placedList().length === 0);
  }

  /* ================================================================ [3] 실제 모듈 종단간 (jsdom) */
  console.log('\n[3] 종단간 — WorldHub → cpl:world → KayKitWorlds 3D · Wardrobe 저장/복원 · 새로고침 복원');
  function bootApp(store) {
    const dom = new JSDOM('<!doctype html><html><head></head><body class="mode-field"><div id="hudTR"></div><div id="hudTL"></div></body></html>',
      { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
    const win = dom.window;
    win.innerWidth = 390; win.innerHeight = 844;
    if (store) for (const k of Object.keys(store)) win.localStorage.setItem(k, store[k]);
    const log = [], missing = [];
    win.THREE = makeThree(log, missing);
    win.fetch = (url) => {
      const f = String(url).split('?')[0];
      if (!fs.existsSync(P(f))) return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(P(f), 'utf8'))) });
    };
    const events = [];
    win.eval(read('js/petland-data.js'));
    const D = win.CPL; D.D = D;
    D.UI = { toast() {}, refreshHud() {}, updateContextLabel() {} };
    D.app = { mode: 'field', started: true, ready: true };
    D.W = {
      ASSETS: { heroes: {} },
      field: { scene: new win.THREE.Group(), solids: [], occluders: [], player: { x: 0, z: 0, y: 0, vx: 0, vy: 0, vz: 0, facing: 0 } },
      resetFieldCameraAndBasis() {},
      buildFieldScene() { const sc = new win.THREE.Group(); sc.name = 'fieldRebuilt'; D.W.field.scene = sc; D.W.field.solids = []; D.W.field.occluders = []; return 'built'; }
    };
    win.addEventListener('cpl:world', (ev) => events.push(ev.detail));
    win.eval(read('js/petland-v153-kaykit-catalog.js'));
    win.eval(read('js/petland-v153-world-hub.js'));
    win.eval(read('js/petland-v153-kaykit-worlds.js'));
    win.eval(read('js/petland-v153-wardrobe.js'));
    win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
    return { dom, win, D, log, missing, events };
  }
  const dump = (win) => { const o = {}; for (let i = 0; i < win.localStorage.length; i++) { const k = win.localStorage.key(i); o[k] = win.localStorage.getItem(k); } return o; };

  const A = bootApp(null);
  await settle();
  const DA = A.D;
  DA.load();
  await settle();
  ok('부팅 — WorldHub·KayKitWorlds·Wardrobe boots 1 · 카탈로그 로드됨', DA.WorldHub.stats.boots === 1 && DA.KayKitWorlds.stats.boots === 1 && DA.Wardrobe.stats.boots === 1 && DA.KayKitCatalog.isReady());
  for (const w of ['forest', 'medieval', 'city']) {
    const before = A.events.length;
    const res = DA.WorldHub.enterWorld(w);
    await settle(24);
    const K = DA.KayKitWorlds;
    const ev = A.events[before];
    ok('WorldHub ' + w + ' → cpl:world 발화(detail.world=' + w + ') → KayKitWorlds 3D 부착 29개(근경 5+외곽 24) · 누락 파일 0 · 새 그룹 1개',
      res.ok && !!ev && ev.world === w && ev.action === 'plaza' && K.currentTheme() === w && K.placedList().length === 29 &&
      !!K.getGroup() && K.getGroup().parent === DA.W.field.scene && DA.W.field.scene.children.length === 1 && A.missing.length === 0,
      { ev: ev && ev.world, theme: K.currentTheme(), placed: K.placedList().length, missing: A.missing });
  }
  ok('중세 왕국 — 보조 팩 city/streetlight 추가 로드(extraLoads ' + DA.KayKitWorlds.stats.extraLoads + ')', DA.KayKitWorlds.stats.extraLoads >= 1 && A.log.some(u => /city\/[Ss]treetlight\.gltf$/.test(u)));
  ok('로드된 모든 URL 이 실존 파일 — ' + A.log.length + '건', A.log.length >= 24 * 3 && A.log.every(u => fs.existsSync(P(u))));
  DA.WorldHub.enterWorld('forest'); await settle(24);
  DA.save();
  const saved = JSON.parse(dump(A.win)[DA.SAVE_KEY]);
  ok('저장 — ' + DA.SAVE_KEY + ' · worldHub.theme=forest · SAVE_VERSION 불변', saved.worldHub.theme === 'forest' && saved.version === DA.SAVE_VERSION);
  const eq = DA.Wardrobe.equip('weapon', 'sword_1handed');
  DA.Wardrobe.equip('shield', 'shield_round'); DA.Wardrobe.equip('accessory', 'quiver');
  const saved2 = JSON.parse(dump(A.win)[DA.SAVE_KEY]);
  ok('Wardrobe 장착 → localStorage 즉시 저장 (weapon/shield/accessory) · body 속성 동기화',
    eq.ok && eq.saved && saved2.wardrobe.weapon === 'sword_1handed' && saved2.wardrobe.shield === 'shield_round' && saved2.wardrobe.accessory === 'quiver' &&
    A.win.document.body.getAttribute('data-v153-weapon') === 'sword_1handed' && A.win.document.body.getAttribute('data-v153-accessory') === 'quiver');
  const item0 = DA.Wardrobe.getItem('weapon', 'sword_1handed');
  let gItem = null; try { gItem = await DA.KayKitCatalog.loadModel(item0); } catch (e) { gItem = null; }
  ok('실 카탈로그로 옷장 아이템 loadModel(item) → gltf.scene (파일 assets/models/kaykit/adventurers/sword_1handed.gltf)', !!gItem && !!gItem.scene && A.log.includes('assets/models/kaykit/adventurers/sword_1handed.gltf'));
  const store = dump(A.win);
  A.dom.window.close();

  /* 새로고침 — 같은 localStorage 로 재부팅, petland.js 처럼 D.load() → 유산 로딩 후 buildFieldScene() */
  const B = bootApp(store);
  await settle();
  const DB = B.D;
  const loadOk = DB.load();
  await settle();
  ok('재부팅 D.load() — worldHub.theme=forest · Wardrobe 장착 3종 복원 · body 속성 복원',
    loadOk === true && DB.game.worldHub.theme === 'forest' && JSON.stringify(DB.Wardrobe.getEquipped()) === JSON.stringify({ weapon: 'sword_1handed', shield: 'shield_round', accessory: 'quiver' }) &&
    B.win.document.body.getAttribute('data-v153-weapon') === 'sword_1handed' && B.win.document.body.getAttribute('data-v153-world') === 'forest');
  DB.W.buildFieldScene();
  await settle(24);
  const KB = DB.KayKitWorlds;
  ok('새로고침 복원 — D.load 뒤 첫 buildFieldScene 에서 저장 테마 forest 3D 29개 재부착(수정 전 0개)',
    KB.currentTheme() === 'forest' && KB.placedList().length === 29 && !!KB.getGroup() && KB.getGroup().parent === DB.W.field.scene && DB.W.field.solids.filter(x => x.v153).length > 0,
    { theme: KB.currentTheme(), placed: KB.placedList().length, reason: KB.inspect().lastReason });
  const resPlaza = DB.WorldHub.enterWorld('plaza'); await settle(12);
  ok('plaza 복귀 — 3D 소품·솔리드 0 · 테마 저장 plaza',
    resPlaza.ok && KB.currentTheme() === 'plaza' && KB.placedList().length === 0 && DB.W.field.scene.children.length === 0 && DB.W.field.solids.filter(x => x.v153).length === 0 && DB.game.worldHub.theme === 'plaza');
  B.dom.window.close();

  console.log('\n============================================================');
  console.log((FAIL ? 'FAIL' : 'ALL PASS') + ' — v155 world-audit: PASS ' + PASS + ' / FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
})();
