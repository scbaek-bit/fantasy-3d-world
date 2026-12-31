/* 🏰 v158 병렬 1 — WorldHub 테마 월드 전용 하늘·조명·안개·도착 토스트 검증 (petland-v153-kaykit-worlds.js 무드 확장)
   실행: node tests/v158-world-mood.test.js   (Node 전용 · 브라우저 0 · 네트워크 0)

   [0] 문법·보존 — node --check · 금지 생성자 0 · SAVE_KEY/SAVE_VERSION/localStorage 0 · MOODS 계약(토스트 문구·틴트)
   [1] 3테마 전환 + 0.45초 lerp — forest/medieval/city 각각 TOD 기준 틴트 · 조명·안개 변경 · 중첩 틴트 0 · 서로 구분
   [2] plaza 정확 원복 — 스냅샷과 모든 값 완전 일치 · 추가 프레임에도 재틴트 0 · plaza 토스트 0 · 재진입 가능
   [3] cpl:world 이벤트 종단 — forest→arcade/aqua 무시(무드 유지)→medieval→plaza 원복→city
   [4] 재부팅 복원 — boot(무토스트) · buildFieldScene 새 씬·라이트에서 저장 테마 forest 무드 재적용 · 새 기준선 plaza 원복
   [5] disposeCurrent 원복 · 미로드/라이트 없음 조용히 스킵 · updateField 없는 정적 폴백 · silent/토스트 예외 안전
   [6] 통계 · SAVE_KEY/SAVE_VERSION 불변 · D.game 불변
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MODULE_PATH = path.join(ROOT, 'js/petland-v153-kaykit-worlds.js');
const MODULE_SRC = fs.readFileSync(MODULE_PATH, 'utf8');

let PASS = 0, FAIL = 0, CHECKS = 0;
const FAILS = [];
function ok(name, cond, detail) {
  CHECKS++;
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function approx(a, b, eps) { return Math.abs(a - b) <= (eps == null ? 1e-6 : eps); }
function tick(ms) { return new Promise(function (r) { setTimeout(r, ms == null ? 1 : ms); }); }
async function settle(n) { for (let i = 0; i < (n || 12); i++) await tick(2); }

/* ================================================================ 가짜 THREE (v153 테스트와 동일 규약) */
function makeThree() {
  let uid = 0;
  function vec(v) {
    return { x: v || 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; }, setScalar(s) { this.x = s; this.y = s; this.z = s; } };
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
    clone(recursive) {
      const c = new this.constructor();
      c.name = this.name; c.visible = this.visible; c.userData = Object.assign({}, this.userData || {});
      c.position.set(this.position.x, this.position.y, this.position.z);
      c.rotation.x = this.rotation.x; c.rotation.y = this.rotation.y; c.rotation.z = this.rotation.z;
      c.scale.set(this.scale.x, this.scale.y, this.scale.z);
      if (recursive !== false) for (const ch of this.children) c.add(ch.clone(true));
      return c;
    }
  }
  class FakeGroup extends FakeNode { constructor() { super('Group'); } }
  class FakeMesh extends FakeNode {
    constructor(geometry, material) { super('Mesh'); this.isMesh = true; this.geometry = geometry; this.material = material; this.castShadow = false; this.receiveShadow = false; }
    clone(recursive) {
      const m = new FakeMesh(this.geometry, this.material);
      m.name = this.name; m.visible = this.visible; m.userData = Object.assign({}, this.userData || {});
      m.position.set(this.position.x, this.position.y, this.position.z); m.rotation.y = this.rotation.y; m.scale.set(this.scale.x, this.scale.y, this.scale.z);
      if (recursive !== false) for (const ch of this.children) m.add(ch.clone(true));
      return m;
    }
  }
  const T = { Group: FakeGroup, Object3D: FakeNode, Mesh: FakeMesh };
  T.GLTFLoader = function GLTFLoader() {};
  return { THREE: T, FakeGroup, FakeMesh, FakeNode };
}

function makeFakeCatalog(K, tp, opts) {
  opts = opts || {};
  const entries = {};
  const calls = { loadTheme: [], loadModel: [] };
  function featuredOf(pack) {
    const out = [], plan = K.PLANS[pack] || [];
    for (let i = 0; i < plan.length; i++) {
      const e = K.normalizeEntry(pack, plan[i], i);
      if (e.pack !== pack) continue;
      if (out.indexOf(e.id) < 0) out.push(e.id);
    }
    return out;
  }
  function entry(pack, id) {
    const key = pack + '/' + String(id).toLowerCase();
    if (entries[key]) return entries[key];
    const tex = { isTexture: true, disposed: 0, userData: {}, dispose() { this.disposed++; } };
    const mat = { isMeshStandardMaterial: true, map: tex, disposed: 0, userData: {}, dispose() { this.disposed++; } };
    const geo = { isBufferGeometry: true, disposed: 0, userData: {}, dispose() { this.disposed++; } };
    const root = new tp.FakeGroup(); root.name = 'scene:' + key;
    const mesh = new tp.FakeMesh(geo, mat); mesh.name = 'mesh:' + id; root.add(mesh);
    entries[key] = { key: key, pack: pack, id: id, size: K.SIZES[id] || [1, 1, 1], gltf: { scene: root, animations: [] } };
    return entries[key];
  }
  function buildTheme(theme) {
    const ids = featuredOf(theme), models = [];
    for (const id of ids) { const e = entry(theme, id); models.push({ key: e.key, pack: theme, id: id, size: e.size, gltf: e.gltf }); }
    return { theme: theme, pack: theme, models: models, failed: [] };
  }
  return {
    calls: calls,
    isReady() { return true; },
    loadCatalog() { return Promise.resolve({}); },
    loadTheme(theme) { calls.loadTheme.push(theme); return Promise.resolve(buildTheme(theme)); },
    loadModel(pack, id) { calls.loadModel.push(pack + '/' + id); return Promise.resolve(entry(pack, id).gltf); }
  };
}

/* ================================================================ 가짜 필드 세계 (fog · hemi · sun + TOD updateField) */
const BASE = {
  fog: [0.62, 0.82, 1.0], fogNear: 104, fogFar: 430,
  hemiSky: [1.0, 0.96, 0.88], hemiGround: [0.36, 0.54, 0.32], hemiI: 0.30,
  sunCol: [1.0, 0.94, 0.80], sunI: 1.20
};
function mkColor(a) {
  return { isColor: true, r: a[0], g: a[1], b: a[2], setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; } };
}
function mkLights(sc, base) {
  const fog = { isFog: true, color: mkColor(base.fog), near: base.fogNear, far: base.fogFar };
  const hemi = { isHemisphereLight: true, color: mkColor(base.hemiSky), groundColor: mkColor(base.hemiGround), intensity: base.hemiI };
  const sun = { isDirectionalLight: true, color: mkColor(base.sunCol), intensity: base.sunI };
  sc.fog = fog;
  return { fog: fog, hemi: hemi, sun: sun };
}
function readLights(field) {
  const fg = field.scene.fog, hm = field.hemi, sn = field.sun;
  return {
    fogR: fg.color.r, fogG: fg.color.g, fogB: fg.color.b, fogNear: fg.near, fogFar: fg.far,
    hemiR: hm.color.r, hemiG: hm.color.g, hemiB: hm.color.b,
    hemiGr: hm.groundColor.r, hemiGg: hm.groundColor.g, hemiGb: hm.groundColor.b, hemiI: hm.intensity,
    sunR: sn.color.r, sunG: sn.color.g, sunB: sn.color.b, sunI: sn.intensity
  };
}
function sameVals(a, b) {
  const keys = Object.keys(a);
  for (const k of keys) if (a[k] !== b[k]) return false;
  return keys.length === Object.keys(b).length;
}
function closeVals(a, b, eps) {
  const keys = Object.keys(a), bad = {};
  for (const k of keys) if (!approx(a[k], b[k], eps)) bad[k] = [a[k], b[k]];
  return Object.keys(bad).length ? bad : null;
}
/* 예상 목표값 — TOD 기준값에 MOODS 배율을 곱한 값 (테스트가 직접 계산) */
function expectedTarget(theme, base, K) {
  const m = K.MOODS[theme];
  return {
    fogR: base.fogR * m.fog[0], fogG: base.fogG * m.fog[1], fogB: base.fogB * m.fog[2],
    fogNear: base.fogNear * m.fogNear, fogFar: base.fogFar * m.fogFar,
    hemiR: base.hemiR * m.hemiSky[0], hemiG: base.hemiG * m.hemiSky[1], hemiB: base.hemiB * m.hemiSky[2],
    hemiGr: base.hemiGr * m.hemiGround[0], hemiGg: base.hemiGg * m.hemiGround[1], hemiGb: base.hemiGb * m.hemiGround[2],
    hemiI: base.hemiI * m.hemiI,
    sunR: base.sunR * m.sun[0], sunG: base.sunG * m.sun[1], sunB: base.sunB * m.sun[2],
    sunI: base.sunI * m.sunI
  };
}

function makeSandbox(opts) {
  opts = opts || {};
  const tp = makeThree();
  const listeners = {};
  const sb = { console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, Promise: Promise };
  sb.window = sb; sb.globalThis = sb;
  const D = {};
  sb.CPL = D;
  sb.THREE = tp.THREE;
  if (opts.save !== false) { D.SAVE_KEY = 'cube-pet-land-v37-save'; D.SAVE_VERSION = 37; }
  if (opts.catalog !== false) {
    /* 카탈로그는 K0 의 PLANS 가 필요하므로 임시 컨텍스트에서 먼저 읽는다 */
    const K0 = baseExports();
    sb.KayKitCatalog = makeFakeCatalog(K0, tp, opts);
  }
  const calls = { updateField: 0, build: 0, toasts: [] };
  let world = null;
  if (opts.field !== false) {
    const base = Object.assign({}, BASE);
    const scene = new tp.FakeGroup(); scene.name = 'field-scene';
    const lights = mkLights(scene, base);
    if (opts.fogOnly) { /* hemi/sun 없음 */ }
    const field = { scene: scene, solids: [], occluders: [], v58Props: [] };
    if (!opts.noLights && !opts.fogOnly) { field.hemi = lights.hemi; field.sun = lights.sun; }
    if (opts.fogOnly) field.hemi = null;
    const W = {
      field: field,
      buildFieldScene: function () {
        calls.build++;
        const sc = new tp.FakeGroup(); sc.name = 'field-rebuilt-' + calls.build;
        const l2 = mkLights(sc, base);
        W.field.scene = sc; W.field.solids = []; W.field.occluders = []; W.field.v58Props = [];
        if (opts.noLights) { W.field.hemi = null; W.field.sun = null; }
        else if (opts.fogOnly) { W.field.hemi = null; W.field.sun = null; }
        else { W.field.hemi = l2.hemi; W.field.sun = l2.sun; }
        return 'built';
      }
    };
    if (!opts.noUpdateField) {
      W.updateField = function () {
        calls.updateField++;
        const sc = W.field.scene, fg = sc && sc.fog, hm = W.field.hemi, sn = W.field.sun;
        if (fg && fg.color) { fg.color.setRGB(base.fog[0], base.fog[1], base.fog[2]); fg.near = base.fogNear; fg.far = base.fogFar; }
        if (hm && hm.color) {
          hm.color.setRGB(base.hemiSky[0], base.hemiSky[1], base.hemiSky[2]);
          hm.groundColor.setRGB(base.hemiGround[0], base.hemiGround[1], base.hemiGround[2]);
          hm.intensity = base.hemiI;
        }
        if (sn && sn.color) { sn.color.setRGB(base.sunCol[0], base.sunCol[1], base.sunCol[2]); sn.intensity = base.sunI; }
        return 'updated';
      };
    }
    world = { tp: tp, W: W, calls: calls, base: base };
  }
  if (world) D.W = world.W;
  if (opts.ui !== false) {
    D.UI = { toast: function (text, cls) { calls.toasts.push({ text: text, cls: cls }); } };
    if (opts.toastThrows) D.UI.toast = function () { throw new Error('toast boom'); };
  }
  if (opts.gameTheme) D.game = { worldHub: { theme: opts.gameTheme }, coins: 777 };
  if (opts.addEvent) {
    sb.addEventListener = function (type, fn) { (listeners[type] = listeners[type] || []).push(fn); };
    sb.dispatchEvent = function (ev) { (listeners[ev.type] || []).slice().forEach(function (fn) { fn(ev); }); };
  }
  vm.createContext(sb);
  new vm.Script(MODULE_SRC, { filename: 'petland-v153-kaykit-worlds.js' }).runInContext(sb);
  return { sb: sb, D: D, K: sb.KayKitWorlds, world: world, calls: calls, listeners: listeners, tp: tp };
}

function baseExports() {
  const sb = { console: console };
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  new vm.Script(MODULE_SRC, { filename: 'petland-v153-kaykit-worlds.js' }).runInContext(sb);
  return sb.KayKitWorlds;
}

(async function main() {
  const K0 = baseExports();
  const TOAST = { forest: '🌲 에메랄드 숲에 도착했어요!', medieval: '🏰 중세 왕국에 도착했어요!', city: '🏙️ 모던 시티에 도착했어요!' };

  /* ================================================================ [0] 문법 · 정적 계약 */
  console.log('\n[0] 문법 · 금지 생성자 0 · 저장 코드 0 · MOODS 계약');
  {
    const c1 = spawnSync(process.execPath, ['--check', MODULE_PATH], { encoding: 'utf8' });
    const c2 = spawnSync(process.execPath, ['--check', __filename], { encoding: 'utf8' });
    ok('node --check 모듈 (exit 0)', c1.status === 0, c1.stderr);
    ok('node --check 테스트 (exit 0)', c2.status === 0, c2.stderr);
    const forbidden = /(RingGeometry|CircleGeometry|TorusGeometry|SpriteMaterial|LineBasicMaterial|LineDashedMaterial|PointsMaterial|LineLoop|new\s+THREE\.(Sprite|Line|LineSegments|Points|Color|Fog|Vector3)\b)/.exec(MODULE_SRC);
    ok('금지: 링/라인/스프라이트 + new THREE.Color/Fog 등 신규 할당 0', forbidden === null, forbidden && forbidden[0]);
    ok('저장 코드 0 — SAVE_KEY/SAVE_VERSION/localStorage/sessionStorage 미사용',
      !/SAVE_KEY|SAVE_VERSION|localStorage|sessionStorage/.test(MODULE_SRC));
    ok('MOOD_DUR = 0.45초 · MOODS 키 = forest/medieval/city (plaza 무드 없음)',
      K0.MOOD_DUR === 0.45 && JSON.stringify(Object.keys(K0.MOODS).sort()) === JSON.stringify(['city', 'forest', 'medieval']));
    ok('도착 토스트 문구 3종 정확 일치', K0.MOODS.forest.toast === TOAST.forest && K0.MOODS.medieval.toast === TOAST.medieval && K0.MOODS.city.toast === TOAST.city,
      [K0.MOODS.forest.toast, K0.MOODS.medieval.toast, K0.MOODS.city.toast]);
    let badTint = [];
    for (const t of ['forest', 'medieval', 'city']) {
      const m = K0.MOODS[t];
      for (const k of ['fog', 'hemiSky', 'hemiGround', 'sun']) {
        if (!Array.isArray(m[k]) || m[k].length !== 3 || !m[k].every(function (v) { return typeof v === 'number' && isFinite(v) && v > 0; })) badTint.push(t + '.' + k);
      }
      for (const k of ['fogNear', 'fogFar', 'hemiI', 'sunI']) if (!(typeof m[k] === 'number' && isFinite(m[k]) && m[k] > 0)) badTint.push(t + '.' + k);
    }
    ok('3테마 틴트 계약 — fog/hemiSky/hemiGround/sun 3채널 + near/far/조도 배율 유효', badTint.length === 0, badTint);
    ok('3테마 틴트가 서로 다름 · 각각 기준(1,1,1/1.0)과 다름', (function () {
      const sig = function (t) { const m = K0.MOODS[t]; return JSON.stringify([m.fog, m.hemiSky, m.hemiGround, m.sun, m.fogNear, m.fogFar, m.hemiI, m.sunI]); };
      const s = ['forest', 'medieval', 'city'].map(sig);
      return s[0] !== s[1] && s[1] !== s[2] && s[0] !== s[2] && s.every(function (x) { return x.indexOf('1,1,1') < 0; });
    })());
    ok('헤더 v158 테마 무드·도착 토스트 표기', /v158/.test(MODULE_SRC) && /에메랄드 숲에 도착했어요!/.test(MODULE_SRC) && /중세 왕국에 도착했어요!/.test(MODULE_SRC) && /모던 시티에 도착했어요!/.test(MODULE_SRC));
    ok('moodInfo/startMood/stopMood/ensureMoodHook 노출', ['moodInfo', 'startMood', 'stopMood', 'ensureMoodHook'].every(function (k) { return typeof K0[k] === 'function'; }) && typeof K0.moodInfo() === 'object');
  }

  /* ================================================================ [1] 3테마 전환 + 0.45초 lerp */
  console.log('\n[1] 3테마 전환 — 0.45초 색 보간 · 조명/안개 틴트 · 중첩 틴트 0');
  const S = makeSandbox({});
  const K = S.K, W = S.world.W, F = W.field;
  const baseVals = readLights(F);
  const top = S.D;   /* CPL == D */
  const fTarget = expectedTarget('forest', baseVals, K);
  const mTarget = expectedTarget('medieval', baseVals, K);
  const cTarget = expectedTarget('city', baseVals, K);
  {
    ok('초기 — 테마 plaza · 무드 비활성 · 스냅샷 없음 · updateField 미훅', K.currentTheme() === 'plaza' && K.moodInfo().active === false && K.moodInfo().theme === 'plaza' && K.moodInfo().hasSnapshot === false && !W.updateField.__v153kwMoodHooked);
    ok('초기 조명/안개 = plaza 기준값', sameVals(readLights(F), baseVals));

    const rF = await K.applyTheme('forest');
    ok('forest applyTheme ok · placed 24', rF.ok === true && rF.placed === 24, rF);
    ok('forest 진입 — 무드 활성(theme forest) · prog 0 · updateField 1회 래핑', K.moodInfo().active === true && K.moodInfo().theme === 'forest' && K.moodInfo().prog === 0 && W.updateField.__v153kwMoodHooked === true && K.moodInfo().hooked === true, K.moodInfo());
    ok('숲 도착 토스트 1줄 — "' + TOAST.forest + '" (good)', S.calls.toasts.length === 1 && S.calls.toasts[0].text === TOAST.forest && S.calls.toasts[0].cls === 'good', S.calls.toasts);
    ok('스냅샷 = plaza 기준값 100% 일치', closeVals(K.moodInfo().snapshot, baseVals, 1e-12) === null, K.moodInfo().snapshot);

    /* 0.45초 보간: 0.15초 × 3프레임 */
    W.updateField(0.15);
    const v1 = readLights(F);
    const a1 = 0.15 / 0.45;
    ok('0.15초(1/3) — lerp 중간값(안개 R/G) · 아직 목표 아님',
      approx(v1.fogR, baseVals.fogR + (fTarget.fogR - baseVals.fogR) * a1, 1e-9) &&
      approx(v1.fogG, baseVals.fogG + (fTarget.fogG - baseVals.fogG) * a1, 1e-9) &&
      approx(K.moodInfo().prog, a1, 1e-3) && Math.abs(v1.fogR - fTarget.fogR) > 1e-4, { v1R: v1.fogR, exp: baseVals.fogR + (fTarget.fogR - baseVals.fogR) * a1, prog: K.moodInfo().prog });
    W.updateField(0.15);
    const v2 = readLights(F);
    const a2 = 0.30 / 0.45;
    ok('0.30초(2/3) — lerp 2/3 지점(안개 B·near) · 1/3보다 목표에 가까움',
      approx(v2.fogB, baseVals.fogB + (fTarget.fogB - baseVals.fogB) * a2, 1e-9) &&
      approx(v2.fogNear, baseVals.fogNear + (fTarget.fogNear - baseVals.fogNear) * a2, 1e-9) &&
      Math.abs(v2.fogR - fTarget.fogR) < Math.abs(v1.fogR - fTarget.fogR), { v2B: v2.fogB, prog: K.moodInfo().prog });
    W.updateField(0.15);
    const fVals = readLights(F);
    ok('0.45초 완료 — forest 목표 틴트와 전 채널 일치 (fog·hemi·sun·near/far·조도)', closeVals(fVals, fTarget, 1e-9) === null, closeVals(fVals, fTarget, 1e-9));
    ok('forest 틴트 방향 — 초록빛 안개(R↓ G↑ B↓) · 안개 거리 ↓ · 반구 녹색광 ↑ · 미세 초록 햇살',
      fVals.fogG > baseVals.fogG && fVals.fogR < baseVals.fogR && fVals.fogB < baseVals.fogB &&
      fVals.fogNear < baseVals.fogNear && fVals.fogFar < baseVals.fogFar &&
      fVals.hemiI > baseVals.hemiI && fVals.hemiG > baseVals.hemiG && fVals.sunB < baseVals.sunB && fVals.sunG > baseVals.sunG,
      { fog: [fVals.fogR, fVals.fogG, fVals.fogB], base: [baseVals.fogR, baseVals.fogG, baseVals.fogB], hemiI: fVals.hemiI });
    W.updateField(0.016); W.updateField(0.016); W.updateField(0.016);
    ok('추가 프레임 3회 — 목표 고정(틴트 중첩 0 · 재곱셈 없음)', closeVals(readLights(F), fTarget, 1e-12) === null, closeVals(readLights(F), fTarget, 1e-12));

    const rF2 = await K.applyTheme('forest');
    ok('같은 테마 재요청 — reused · 토스트 중복 0 · 무드 유지', rF2.ok === true && rF2.reused === true && S.calls.toasts.length === 1 && K.moodInfo().theme === 'forest' && K.moodInfo().active === true);

    /* forest → medieval (테마 간 전환도 0.45초 보간) */
    const rM = await K.applyTheme('medieval');
    ok('medieval 전환 — ok · 도착 토스트 "' + TOAST.medieval + '" · prog 0 리셋 · 스냅샷은 plaza 기준 유지',
      rM.ok === true && S.calls.toasts.length === 2 && S.calls.toasts[1].text === TOAST.medieval && K.moodInfo().theme === 'medieval' && K.moodInfo().prog === 0 &&
      closeVals(K.moodInfo().snapshot, baseVals, 1e-12) === null, { t: S.calls.toasts, m: K.moodInfo() });
    W.updateField(0.15);
    const m1 = readLights(F);
    ok('medieval 0.15초 — 이전 숲 색에서 중세 목표로 lerp(1/3) 중간값', approx(m1.fogR, fVals.fogR + (mTarget.fogR - fVals.fogR) * a1, 1e-9) && approx(m1.fogB, fVals.fogB + (mTarget.fogB - fVals.fogB) * a1, 1e-9) && Math.abs(m1.fogR - mTarget.fogR) > 1e-3, { m1R: m1.fogR, exp: fVals.fogR + (mTarget.fogR - fVals.fogR) * a1 });
    W.updateField(0.15); W.updateField(0.15);
    const mVals = readLights(F);
    ok('medieval 0.45초 완료 — 따뜻한 황금빛 노을 틴트 전 채널 일치', closeVals(mVals, mTarget, 1e-9) === null, closeVals(mVals, mTarget, 1e-9));
    ok('medieval 틴트 방향 — 안개 R↑ B↓ · 가까운 노을 안개 · 반구·햇살 황금빛', mVals.fogR > baseVals.fogR && mVals.fogB < baseVals.fogB && mVals.fogFar < baseVals.fogFar && mVals.sunR > baseVals.sunR && mVals.sunB < baseVals.sunB && mVals.hemiG < baseVals.hemiG, { fog: [mVals.fogR, mVals.fogG, mVals.fogB], sun: [mVals.sunR, mVals.sunG, mVals.sunB] });

    /* medieval → city */
    const rC = await K.applyTheme('city');
    ok('city 전환 — ok · 도착 토스트 "' + TOAST.city + '" · 스냅샷 유지', rC.ok === true && S.calls.toasts.length === 3 && S.calls.toasts[2].text === TOAST.city && K.moodInfo().theme === 'city' && closeVals(K.moodInfo().snapshot, baseVals, 1e-12) === null);
    W.updateField(0.15); W.updateField(0.15); W.updateField(0.15);
    const cVals = readLights(F);
    ok('city 0.45초 완료 — 상쾌한 스카이블루 틴트 전 채널 일치', closeVals(cVals, cTarget, 1e-9) === null, closeVals(cVals, cTarget, 1e-9));
    ok('city 틴트 방향 — 안개 B↑ R↓ · 먼 시야 확보(far↑) · 하늘광·햇살 차갑게', cVals.fogB > baseVals.fogB && cVals.fogR < baseVals.fogR && cVals.fogFar > baseVals.fogFar && cVals.fogNear > baseVals.fogNear && cVals.sunB > baseVals.sunB && cVals.hemiI > baseVals.hemiI, { fog: [cVals.fogR, cVals.fogG, cVals.fogB], far: cVals.fogFar });

    ok('3테마 결과 서로 구분 — forest/medieval/city 안개·조명 모두 다름', (function () {
      const s = [fVals, mVals, cVals].map(function (v) { return JSON.stringify([v.fogR, v.fogG, v.fogB, v.fogNear, v.fogFar, v.hemiR, v.hemiB, v.sunR, v.sunB, v.sunI]); });
      return s[0] !== s[1] && s[1] !== s[2] && s[0] !== s[2];
    })());
    ok('3테마 모두 plaza 기준값과 다름', [fVals, mVals, cVals].every(function (v) { return closeVals(v, baseVals, 1e-6) !== null; }));
  }

  /* ================================================================ [2] plaza 정확 원복 */
  console.log('\n[2] plaza 복귀 — 스냅샷 100% 정확 원복 · 재틴트 0 · plaza 토스트 0');
  {
    const toastN = S.calls.toasts.length;
    const rP = await K.applyTheme('plaza');
    const pVals = readLights(F);
    ok('plaza 전환 — ok · hidden · placed 0 · 그룹 0', rP.ok === true && rP.hidden === true && rP.placed === 0 && K.inspect().hasGroup === false && K.currentTheme() === 'plaza');
    ok('plaza 복귀 — 안개·반구·태양 전 값이 스냅샷과 완전 일치(=== · 오차 0)', sameVals(pVals, baseVals), { pVals: pVals, baseVals: baseVals });
    ok('plaza 복귀 — 무드 비활성 · theme plaza · 스냅샷 해제 · restore 카운터 1', K.moodInfo().active === false && K.moodInfo().theme === 'plaza' && K.moodInfo().hasSnapshot === false && K.moodInfo().restores >= 1 && K.stats.moodRestores >= 1, K.moodInfo());
    ok('plaza 복귀 — 광장 토스트 없음(토스트 수 그대로)', S.calls.toasts.length === toastN, S.calls.toasts.length);
    W.updateField(0.2); W.updateField(0.2); W.updateField(0.2);
    ok('plaza 복귀 후 updateField 프레임 3회 — 재틴트 0 · plaza 기준값 그대로', sameVals(readLights(F), baseVals), readLights(F));

    const rF3 = await K.applyTheme('forest');
    ok('plaza→forest 재진입 — ok · 도착 토스트 다시 1회 · 무드 활성', rF3.ok === true && S.calls.toasts.length === toastN + 1 && S.calls.toasts[toastN].text === TOAST.forest && K.moodInfo().active === true && K.moodInfo().theme === 'forest');
    W.updateField(0.15); W.updateField(0.15); W.updateField(0.15);
    ok('재진입 0.45초 — forest 목표 틴트 다시 정확 일치', closeVals(readLights(F), fTarget, 1e-9) === null, closeVals(readLights(F), fTarget, 1e-9));
    await K.applyTheme('plaza');
    ok('재진입 후 plaza — 다시 정확 원복(===)', sameVals(readLights(F), baseVals));
  }

  /* ================================================================ [3] cpl:world 종단 */
  console.log('\n[3] cpl:world 이벤트 종단 — forest → arcade/aqua 무시 → medieval → plaza → city');
  {
    const E = makeSandbox({ addEvent: true });
    const KE = E.K, WE = E.world.W, FE = WE.field;
    KE.bindEvents();
    E.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'forest', world: 'forest', theme: 'forest', kaykitTheme: 'forest', status: 'preview', source: 'worldHub' } });
    await settle(16);
    ok('cpl:world forest — 3D 24개 · 무드 forest · 토스트 1', KE.currentTheme() === 'forest' && KE.placedList().length === 24 && KE.moodInfo().theme === 'forest' && KE.moodInfo().active === true && E.calls.toasts.length === 1 && E.calls.toasts[0].text === TOAST.forest, { t: KE.currentTheme(), m: KE.moodInfo(), toast: E.calls.toasts });
    WE.updateField(0.15); WE.updateField(0.15); WE.updateField(0.15);
    ok('forest 프레임 — forest 목표 틴트 적용', closeVals(readLights(FE), fTarget, 1e-9) === null);

    const n1 = E.calls.toasts.length;
    E.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'arcade', world: 'arcade', theme: 'forest', kaykitTheme: null, action: 'arcadeHub', source: 'worldHub' } });
    await settle(8);
    WE.updateField(0.1);
    ok('arcade 이벤트 무시 — 테마/무드 forest 유지 · 토스트 0 · 조명 forest 틴트 유지', KE.currentTheme() === 'forest' && KE.moodInfo().theme === 'forest' && KE.moodInfo().active === true && E.calls.toasts.length === n1 && closeVals(readLights(FE), fTarget, 1e-9) === null, { m: KE.moodInfo(), toast: E.calls.toasts.length });
    E.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'aqua', world: 'aqua', theme: 'medieval', kaykitTheme: null, action: 'aqua', source: 'worldHub' } });
    await settle(8);
    WE.updateField(0.1);
    ok('aqua 이벤트 무시 — 테마/무드/조명 forest 유지', KE.currentTheme() === 'forest' && KE.moodInfo().theme === 'forest' && E.calls.toasts.length === n1 && closeVals(readLights(FE), fTarget, 1e-9) === null);

    E.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'medieval', world: 'medieval', theme: 'medieval', kaykitTheme: 'medieval', status: 'preview', source: 'worldHub' } });
    await settle(16);
    ok('cpl:world medieval — 무드 medieval · 도착 토스트', KE.currentTheme() === 'medieval' && KE.moodInfo().theme === 'medieval' && E.calls.toasts.length === n1 + 1 && E.calls.toasts[n1].text === TOAST.medieval, E.calls.toasts);
    WE.updateField(0.15); WE.updateField(0.15); WE.updateField(0.15);
    ok('medieval 프레임 — 중세 황금 노을 틴트', closeVals(readLights(FE), mTarget, 1e-9) === null, closeVals(readLights(FE), mTarget, 1e-9));

    const n2 = E.calls.toasts.length;
    E.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'plaza', world: 'plaza', theme: 'plaza', kaykitTheme: null, status: 'ready', source: 'worldHub' } });
    await settle(12);
    ok('cpl:world plaza — 소품 0 · 무드 해제 · 조명/안개 기준값 정확 원복 · 광장 토스트 0', KE.currentTheme() === 'plaza' && KE.placedList().length === 0 && KE.moodInfo().active === false && sameVals(readLights(FE), readLights({ scene: FE.scene, hemi: FE.hemi, sun: FE.sun })) && closeVals(readLights(FE), baseVals, 1e-12) === null && E.calls.toasts.length === n2, { l: readLights(FE), m: KE.moodInfo() });

    E.sb.dispatchEvent({ type: 'cpl:world', detail: { id: 'city', world: 'city', theme: 'city', kaykitTheme: 'city', status: 'preview', source: 'worldHub' } });
    await settle(16);
    WE.updateField(0.15); WE.updateField(0.15); WE.updateField(0.15);
    ok('cpl:world city — 스카이블루 틴트 · 도착 토스트 city', KE.currentTheme() === 'city' && KE.moodInfo().theme === 'city' && E.calls.toasts.length === n2 + 1 && E.calls.toasts[n2].text === TOAST.city && closeVals(readLights(FE), cTarget, 1e-9) === null, { m: KE.moodInfo(), toast: E.calls.toasts });
    ok('cpl:world 이벤트 로그 errors 0', E.K.moodInfo().errors === 0 && E.K.stats.errors === 0, { me: E.K.moodInfo().errors, se: E.K.stats.errors });
  }

  /* ================================================================ [4] 재부팅 복원 */
  console.log('\n[4] 재부팅 복원 — boot 무토스트 · buildFieldScene 새 씬/라이트에서 forest 무드 · 새 기준선 plaza 원복');
  {
    /* (a) boot 경로 — 저장 테마 forest, source boot 는 조용히 */
    const B1 = makeSandbox({ gameTheme: 'forest', addEvent: true });
    B1.K.boot();
    await settle(24);
    ok('boot — 저장 테마 forest 복원 · 도착 토스트 0(silent) · 무드 활성', B1.K.currentTheme() === 'forest' && B1.K.placedList().length === 24 && B1.K.moodInfo().theme === 'forest' && B1.K.moodInfo().active === true && B1.calls.toasts.length === 0, { t: B1.K.currentTheme(), toasts: B1.calls.toasts, m: B1.K.moodInfo() });
    B1.world.W.updateField(0.15); B1.world.W.updateField(0.15); B1.world.W.updateField(0.15);
    ok('boot 후 프레임 — forest 목표 틴트 적용', closeVals(readLights(B1.world.W.field), fTarget, 1e-9) === null);

    /* (b) v155 새로고침 흐름 — D.load 후 buildFieldScene 으로 새 씬/새 라이트 생성 → 저장 테마 forest 자동 재적용 */
    const B2 = makeSandbox({ gameTheme: 'forest' });
    ok('hookFieldBuild 설치 — buildFieldScene + updateField 무드 훅', B2.K.hookFieldBuild() === true && B2.world.W.buildFieldScene.__v153kwHooked === true && B2.world.W.updateField.__v153kwMoodHooked === true);
    const built = B2.world.W.buildFieldScene();
    await settle(24);
    const newField = B2.world.W.field;
    ok('buildFieldScene 훅 — 새 씬에 forest 3D 24개 재부착', built === 'built' && B2.K.currentTheme() === 'forest' && B2.K.placedList().length === 24 && B2.K.getGroup().parent === newField.scene, { t: B2.K.currentTheme(), placed: B2.K.placedList().length });
    ok('재부팅 복원 — 새 라이트 기준 무드 forest 활성 · scene-rebuild 토스트 0', B2.K.moodInfo().theme === 'forest' && B2.K.moodInfo().active === true && B2.K.moodInfo().hasSnapshot === true && B2.calls.toasts.length === 0, { m: B2.K.moodInfo(), toasts: B2.calls.toasts });
    B2.world.W.updateField(0.15); B2.world.W.updateField(0.15); B2.world.W.updateField(0.15);
    ok('재부팅 후 프레임 — 새 라이트에 forest 틴트 전 채널 일치', closeVals(readLights(newField), fTarget, 1e-9) === null, closeVals(readLights(newField), fTarget, 1e-9));
    ok('새 스냅샷 = 새 씬의 plaza 기준값', closeVals(B2.K.moodInfo().snapshot, baseVals, 1e-12) === null);

    await B2.K.applyTheme('plaza');
    ok('새 씬에서 plaza 복귀 — 새 스냅샷 기준 정확 원복(===)', sameVals(readLights(newField), baseVals), readLights(newField));

    /* (c) 씬 재구성 중 무드 — 테마 유지 상태에서 buildFieldScene 또 호출 */
    await B2.K.applyTheme('city');
    B2.world.W.updateField(0.15); B2.world.W.updateField(0.15); B2.world.W.updateField(0.15);
    ok('city 틴트 후 씬 재구성 — 새 씬에서 city 무드 다시 페이드인', closeVals(readLights(newField), cTarget, 1e-9) === null);
    const B2toasts = B2.calls.toasts.length;
    B2.world.W.buildFieldScene();
    await settle(24);
    const f3 = B2.world.W.field;
    ok('buildFieldScene 재구성 — 새 씬 city 24개 · scene-rebuild 추가 토스트 0', B2.K.currentTheme() === 'city' && B2.K.placedList().length === 24 && B2.K.getGroup().parent === f3.scene && B2.calls.toasts.length === B2toasts, { t: B2.K.currentTheme(), toasts: B2.calls.toasts });
    B2.world.W.updateField(0.15); B2.world.W.updateField(0.15); B2.world.W.updateField(0.15);
    ok('재구성 후 프레임 — 새 라이트 city 틴트 일치 · 새 스냅샷 보존', closeVals(readLights(f3), cTarget, 1e-9) === null && closeVals(B2.K.moodInfo().snapshot, baseVals, 1e-12) === null, { l: closeVals(readLights(f3), cTarget, 1e-9), m: B2.K.moodInfo() });
    B2.K.disposeCurrent();
    ok('disposeCurrent — 무드 해제 · 새 씬 라이트 기준값 정확 원복(===)', B2.K.moodInfo().active === false && B2.K.moodInfo().theme === 'plaza' && sameVals(readLights(f3), baseVals), readLights(f3));
  }

  /* ================================================================ [5] 안전 — 미로드/라이트 없음/정적 폴백/silent */
  console.log('\n[5] 안전 — 라이트 없음 조용히 스킵 · updateField 없는 정적 폴백 · silent/토스트 예외');
  {
    /* (a) 씬은 있지만 라이트 없음 */
    const N1 = makeSandbox({ noLights: true });
    const r1 = await N1.K.applyTheme('forest');
    N1.world.W.updateField(0.15);
    ok('라이트 없음 — 3D 배치 ok 24 · 무드 비활성 스킵 · 예외/오류 0', r1.ok === true && r1.placed === 24 && N1.K.moodInfo().active === false && N1.K.moodInfo().theme === 'plaza' && N1.K.moodInfo().skips >= 1 && N1.K.moodInfo().errors === 0 && N1.K.stats.errors === 0, { r1: r1.ok, m: N1.K.moodInfo() });
    ok('라이트 없음 — 도착 토스트는 그대로 1회 노출', N1.calls.toasts.length === 1 && N1.calls.toasts[0].text === TOAST.forest, N1.calls.toasts);
    const r1p = await N1.K.applyTheme('plaza');
    ok('라이트 없음 — plaza 복귀도 예외 0', r1p.ok === true && N1.K.moodInfo().active === false);

    /* (b) fog 만 있고 hemi/sun 없음 */
    const N2 = makeSandbox({ fogOnly: true });
    const r2 = await N2.K.applyTheme('medieval');
    ok('fog 만 있고 hemi/sun 없음 — ok 24 · 무드 조용히 스킵 · 오류 0', r2.ok === true && r2.placed === 24 && N2.K.moodInfo().active === false && N2.K.moodInfo().skips >= 1 && N2.K.moodInfo().errors === 0, N2.K.moodInfo());

    /* (c) updateField 없는 정적 필드 — 즉시 적용 폴백 */
    const N3 = makeSandbox({ noUpdateField: true });
    const s3base = readLights(N3.world.W.field);
    const r3 = await N3.K.applyTheme('city');
    ok('updateField 없음 — 정적 폴백으로 즉시 city 틴트 완료(prog 1)', r3.ok === true && N3.K.moodInfo().active === true && N3.K.moodInfo().prog === 1 && N3.K.moodInfo().hooked === false && closeVals(readLights(N3.world.W.field), expectedTarget('city', s3base, N3.K), 1e-9) === null, { m: N3.K.moodInfo(), l: readLights(N3.world.W.field) });
    await N3.K.applyTheme('plaza');
    ok('updateField 없음 — plaza 정확 원복(===)', sameVals(readLights(N3.world.W.field), s3base));

    /* (d) silent · toast:false · D.UI 없음 · toast 예외 */
    const N4 = makeSandbox({});
    const r4 = await N4.K.applyTheme('forest', { silent: true });
    ok('silent:true — 토스트 0 · 무드/배치는 정상', r4.ok === true && r4.placed === 24 && N4.calls.toasts.length === 0 && N4.K.moodInfo().active === true);
    N4.K.stopMood();
    const r4b = await N4.K.applyTheme('forest', { toast: false, force: true });
    ok('toast:false — 토스트 0', r4b.ok === true && N4.calls.toasts.length === 0);
    N4.K.stopMood();
    const r4c = await N4.K.applyTheme('city', { force: true });
    ok('일반 applyTheme — 토스트 1회', r4c.ok === true && N4.calls.toasts.length === 1 && N4.calls.toasts[0].text === TOAST.city);
    const bad = await N4.K.applyTheme('arcade');
    N4.world.W.updateField(0.15);
    ok('arcade 요청 실패 — 무드/조명 city 유지 · 예외 0', bad.ok === false && N4.K.moodInfo().theme === 'city' && N4.K.moodInfo().active === true && N4.K.moodInfo().errors === 0);

    const N5 = makeSandbox({ ui: false });
    const r5 = await N5.K.applyTheme('forest');
    ok('D.UI 없음 — 토스트 생략 · 배치/무드 정상 · 예외 0', r5.ok === true && r5.placed === 24 && N5.K.moodInfo().toasts === 0 && N5.K.moodInfo().errors === 0);

    const N6 = makeSandbox({ toastThrows: true });
    const r6 = await N6.K.applyTheme('forest');
    ok('D.UI.toast 예외 — 삼키고 배치/무드 정상 진행', r6.ok === true && r6.placed === 24 && N6.K.moodInfo().active === true && N6.calls.toasts.length === 0);

    /* (e) 라이트 객체가 일부 이상값(NaN) — 조용히 스킵 */
    const N7 = makeSandbox({});
    N7.world.W.field.scene.fog.near = NaN;
    const r7 = await N7.K.applyTheme('forest');
    ok('안개 near=NaN — 무드 조용히 스킵 · 예외 0', r7.ok === true && r7.placed === 24 && N7.K.moodInfo().active === false && N7.K.moodInfo().errors === 0, N7.K.moodInfo());
  }

  /* ================================================================ [6] 통계 · 불변 */
  console.log('\n[6] 통계 · SAVE_KEY/SAVE_VERSION 불변 · D.game 불변');
  {
    ok('메인 샌드박스 — 전환 4회 · 프레임 기록 · 복원 2회 · errors 0', S.K.moodInfo().transitions >= 4 && S.K.moodInfo().frames > 0 && S.K.moodInfo().restores >= 2 && S.K.moodInfo().errors === 0, S.K.moodInfo());
    ok('inspect().mood 노출', typeof S.K.inspect().mood === 'object' && S.K.inspect().mood.theme === S.K.moodInfo().theme);
    ok('SAVE_KEY/SAVE_VERSION 불변 (cube-pet-land-v37-save / 37)', S.D.SAVE_KEY === 'cube-pet-land-v37-save' && S.D.SAVE_VERSION === 37);
    const E2 = makeSandbox({ gameTheme: 'forest' });
    const gBefore = JSON.stringify(E2.D.game);
    E2.world.W.updateField = E2.world.W.updateField; /* noop */
    E2.K.ensureMoodHook();
    await E2.K.applyTheme('forest');
    E2.world.W.updateField(0.2); E2.world.W.updateField(0.2); E2.world.W.updateField(0.2);
    await E2.K.applyTheme('medieval');
    E2.world.W.updateField(0.2); E2.world.W.updateField(0.2); E2.world.W.updateField(0.2);
    await E2.K.applyTheme('plaza');
    ok('무드 전환 중 D.game 무변경', JSON.stringify(E2.D.game) === gBefore, { before: gBefore, after: JSON.stringify(E2.D.game) });
    ok('비연속 전환(1프레임씩) — errors 0 · plaza 정확 원복(===)', E2.K.moodInfo().errors === 0 && sameVals(readLights(E2.world.W.field), baseVals));
  }

  console.log('\n====================================================');
  console.log('v158-world-mood.test.js — CHECKS ' + CHECKS + ' · PASS ' + PASS + ' · FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:'); FAILS.forEach(function (f) { console.log('  -', f); }); process.exitCode = 1; }
  else console.log('ALL PASS (exit 0)');
})();
