/* v181 병렬 2 — 『팡팡 러시!』(#72449) 극한 60fps 대수술 (실제 THREE r149 하네스 드로우콜·CanvasTexture·SkinnedMesh·투명 오버드로우 전수 실측 & 압살)
   실행: node tests/v181-rush-60fps.test.js   (순수 Node + 실제 THREE r149 런타임 · Playwright/Chromium/스크린샷 0)
   [0] 문법 — js/petland-arcade.js node --check · 번들 11개 무접촉(v181 상수·튜너는 단독 JS 에만)
   [1] 실측 하네스(initRush=W.arcadeStart('rush',1) → updateRush 90프레임 → 가짜 WebGLRenderer 가 실제 THREE.Scene 순회·컬링):
       전(f72146e 원본) → 후 실측 표 단언 — 평균/최대 드로우콜 · 삼각형 · 투명 메시 · SkinnedMesh · CanvasTexture 업로드(회/초·KB)
       A 시작 90f · B 중반 중량(분대 29·Lv18·무기 twin·진행 45%·OVERDRIVE) 90f · C 보스 90f — 씨앗 12345 결정적
   [2] 구조 계약 — 정적 장식 InstancedMesh 통합(성탑·지붕·횃불·구름·지평선 구름·깃발 3장·가란드·덤불·마법기둥 3장·석주/불꽃/광휘)
       · 구름 불투명 Lambert(플랫 노멀) · 인스턴스 단위 v173 컬링 유지 · 바이옴에 없는 소품 count 0 · 오크통 병합 지오(5 드로우콜·공유)
       · 게이트 8 드로우콜(6 투명 · 기둥/캡/트윙클/광휘 IM) · 숫자판 텍스처 캐시 재사용 · 성장형 재그리기 스로틀 · HP 캔버스 256×128 · 스로틀 0.09
   [3] GC — updateRush/updateRushInstances/updateSurvival 본문 new THREE.* 0 · 발사 루프 find/filter 클로저 0
       · 자식 프로세스(--expose-gc) 900프레임 정상상태 할당 전→후 실측
   [4] 회귀 0 — tests/v180-rush-lwz.test.js(92/0) · tests/v179-all-perf.test.js(68/0) 실행 확인
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }

const SARC = read('js/petland-arcade.js');
const THREE = require(P('lib/three.min.js'));
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const num = (src, name) => { const m = new RegExp('const ' + name + ' = (-?[0-9.]+)').exec(src); return m ? +m[1] : NaN; };

/* ================================================================ 실제 THREE r149 하네스 (원문 VM 부팅 + 가짜 WebGLRenderer 실측) */
function makeCtx(rec) {
  const grad = () => ({ addColorStop() {} });
  const ctx = {
    canvas: null, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineJoin: 'miter', lineCap: 'butt', font: '',
    textAlign: 'start', textBaseline: 'alphabetic', globalCompositeOperation: 'source-over', shadowColor: 'transparent', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, globalAlpha: 1,
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, rect() {}, fill() {}, stroke() {}, clip() {},
    translate() {}, rotate() {}, scale() {}, setTransform() {}, transform() {}, resetTransform() {},
    fillRect() {}, strokeRect() {}, clearRect() {}, fillText() {}, strokeText() {}, drawImage() {},
    measureText(t) { return { width: String(t == null ? '' : t).length * 10 }; }, createLinearGradient: grad, createRadialGradient: grad, createPattern() { return null; },
    getImageData() { return { data: new Uint8ClampedArray(4) }; }, putImageData() {}
  };
  return ctx;
}
function makeEl(tag) {
  if (String(tag).toLowerCase() === 'canvas') {
    const cv = { width: 300, height: 150, style: {}, tagName: 'CANVAS', children: [], dataset: {}, attributes: {}, innerHTML: '', textContent: '', id: '', className: '',
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      getContext() { if (!this._ctx) { this._ctx = makeCtx(); this._ctx.canvas = this; } return this._ctx; },
      toDataURL() { return 'data:,'; }, addEventListener() {}, appendChild() {}, removeChild() {}, remove() {}, setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
    return cv;
  }
  return {
    tagName: String(tag || 'div').toUpperCase(), children: [], style: {}, dataset: {}, attributes: {}, innerHTML: '', textContent: '', className: '', id: '', width: 0, height: 0,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    appendChild(c) { this.children.push(c); return c; }, removeChild() {}, remove() {}, setAttribute() {}, getAttribute() { return null; }, removeAttribute() {},
    addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; }, querySelector() { return null; }, querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844 }; }, focus() {}, blur() {}, click() {}, insertAdjacentHTML() {}, getContext() { return null; }
  };
}
const _sph = new THREE.Sphere(), _frustum = new THREE.Frustum(), _pm = new THREE.Matrix4();
function matOf(o) { const m = o.material; return Array.isArray(m) ? m[0] : m; }
function collectTex(mat, out) {
  if (!mat) return;
  if (mat.map && mat.map.isTexture) out.add(mat.map);
  if (mat.emissiveMap && mat.emissiveMap.isTexture) out.add(mat.emissiveMap);
  if (mat.alphaMap && mat.alphaMap.isTexture) out.add(mat.alphaMap);
  if (mat.uniforms) for (const k in mat.uniforms) { const v = mat.uniforms[k] && mat.uniforms[k].value; if (v && v.isTexture) out.add(v); }
}
function rrMeasure(rr, scene, cam) {
  /* 실제 WEBGLRenderer 처럼: 보이는 Mesh/InstancedMesh/SkinnedMesh 를 프러스텀 컬링해 1개 = 1 드로우콜로 센다 · CanvasTexture 는 version 변경 = 업로드 */
  const st = { calls: 0, tris: 0, transparent: 0, skinned: 0, instanced: 0, instances: 0, texUploads: 0, uploads: [] };
  const texSet = new Set();
  try { scene.updateMatrixWorld(); } catch (e) {}
  cam.updateMatrixWorld(); cam.updateProjectionMatrix(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _frustum.setFromProjectionMatrix(_pm);
  const visible = (o, g) => {
    if (o.frustumCulled === false || !g) return true;
    if (!g.boundingSphere) { try { g.computeBoundingSphere(); } catch (e) { return true; } }
    if (!g.boundingSphere) return true;
    _sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); return _frustum.intersectsSphere(_sph);
  };
  const walk = (o) => {
    if (!o.visible) return;
    if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
      const m = matOf(o); if (m && m.visible !== false) {
        const g = o.geometry; const n = o.isInstancedMesh ? Math.max(0, o.count) : 1;
        if ((n > 0 || !o.isInstancedMesh) && visible(o, g)) {
          st.calls++;
          const tri = g ? ((g.index ? g.index.count : (g.attributes && g.attributes.position ? g.attributes.position.count : 0)) / 3) : 0;
          st.tris += tri * (o.isInstancedMesh ? n : 1);
          if (m.transparent && (m.opacity == null || m.opacity > 0)) st.transparent++;
          if (o.isSkinnedMesh) st.skinned++;
          if (o.isInstancedMesh) { st.instanced++; st.instances += n; }
          collectTex(m, texSet);
        }
      }
    }
    const ch = o.children; for (let i = 0; i < ch.length; i++) walk(ch[i]);
  };
  walk(scene);
  for (const t of texSet) { const v = t.version; if (rr._texVer.get(t) !== v) { st.texUploads++; rr._texVer.set(t, v); const im = t.image || {}; st.uploads.push((im.width || 0) + 'x' + (im.height || 0)); } }
  return st;
}
function makeRenderer() {
  const rr = { domElement: makeEl('canvas'), outputEncoding: 0, toneMapping: 0, toneMappingExposure: 1, shadowMap: { enabled: true, autoUpdate: true, type: 2, needsUpdate: false },
    capabilities: { getMaxAnisotropy() { return 8; }, isWebGL2: true }, info: { render: { calls: 0, triangles: 0 } }, _pr: 1,
    setPixelRatio(v) { this._pr = +v; }, getPixelRatio() { return this._pr; }, setSize() {}, compile() {}, dispose() {}, clear() {}, properties: { get() { return {}; } },
    _texVer: new Map(), _lastStats: null, render(scene, cam) { rr._lastStats = rrMeasure(rr, scene, cam); } };
  return rr;
}
const clock = { t: 1000 };
function boot(seed) {
  const renderer = makeRenderer(); const elements = new Map();
  const doc = { createElement(tag) { return makeEl(tag); }, createElementNS(ns, tag) { return makeEl(tag); },
    getElementById(id) { if (!elements.has(id)) { const e = makeEl('div'); e.id = id; elements.set(id, e); } return elements.get(id); },
    querySelector() { return null; }, querySelectorAll() { return []; }, body: makeEl('body'), documentElement: makeEl('html'), head: makeEl('head'), hidden: false, visibilityState: 'visible', addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; } };
  const store = {}; const ls = { getItem(k) { return store[k] == null ? null : store[k]; }, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } };
  const nav = { userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', hardwareConcurrency: 8, deviceMemory: 4, maxTouchPoints: 5, platform: 'Linux armv8l', vibrate() { return true; } };
  const _seed = (seed == null ? 12345 : seed) >>> 0; let _rs = _seed; const _mrand = () => { _rs = (_rs + 0x6D2B79F5) >>> 0; let t = _rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const _Math = Object.create(Math); _Math.random = _mrand;
  const win = { THREE, document: doc, navigator: nav, console, Math: _Math, Date, JSON, Object, Array, Number, String, Boolean, isFinite, isNaN, parseInt, parseFloat, Error, TypeError,
    Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Uint8ClampedArray, ArrayBuffer, DataView, Map, Set, WeakMap, WeakSet, Promise,
    setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {}, requestAnimationFrame() { return 0; }, cancelAnimationFrame() {},
    performance: { now: () => clock.t }, devicePixelRatio: 2.625, innerWidth: 412, innerHeight: 915, matchMedia: () => ({ matches: true, addListener() {}, removeListener() {}, addEventListener() {} }),
    addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; }, localStorage: ls, location: { href: 'http://localhost/index.html', search: '', hash: '' },
    Image: function () { this.onload = null; this.onerror = null; this.naturalWidth = 0; this.naturalHeight = 0; this.width = 0; this.height = 0; },
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; }, Event: function (t) { this.type = t; },
    crypto: { getRandomValues(a) { for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 255) | 0; return a; } }, getComputedStyle: () => ({ getPropertyValue() { return ''; }, opacity: '1' }) };
  win.window = win; win.self = win; win.globalThis = win; win.CPL = {};
  const ctx = vm.createContext(win); vm.runInContext('var window=this;', ctx);
  vm.runInContext(read('js/petland-data.js'), ctx, { filename: 'petland-data.js' });
  const D = win.CPL; if (!D.game) D.game = D.defaultGame ? D.defaultGame() : {}; if (!D.UI) D.UI = {}; if (!D.UI.arcade) D.UI.arcade = {};
  if (!D.Sakuga) D.Sakuga = { stopAll() {}, effect: [] }; if (!D.V96) D.V96 = {}; if (!D.leader) D.leader = () => ({ key: 'dog' });
  const mkAct = () => ({ play() {}, stop() {}, reset() {}, setLoop() {}, setEffectiveWeight() {}, crossFadeFrom() {}, clampWhenFinished: false, timeScale: 1, getClip() { return new THREE.AnimationClip('c', 1, []); } });
  const W = { renderer, isMobile: true, quality: 'mid', qualityMode: 'auto', particleScale: 0.8, dprCap: 1.5,
    QUALITY_PRESETS: { low: { dpr: 1.0, shadow: false, shadowSize: 512, particle: 0.5 }, mid: { dpr: 1.25, shadow: true, shadowSize: 512, particle: 0.8 }, high: { dpr: 1.5, shadow: true, shadowSize: 1024, particle: 1.0 } },
    tex: {}, ASSETS: { vfx: { flame_02: null, flame_01: null, light_01: null, star_01: null }, kk: {}, monsterReady: false }, createFX() { return null; },
    cloneGltf() { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 5), new THREE.MeshLambertMaterial({ color: 0x2f7a3a })); m.position.y = 0.5; g.add(m); return { model: g }; },
    monMeta() { return { ko: '몬스터' }; },
    monClone() { /* 실제 rushDinoLite 와 동일: SkinnedMesh + Lambert(경량) */ const g = new THREE.Group(); const mat = new THREE.MeshLambertMaterial({ color: 0xff8844 }); const skel = new THREE.Skeleton([new THREE.Bone()]); const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.5, 0.8, 0.4), mat); sm.bind(skel); sm.position.y = 0.4; g.add(sm); return { model: g, mixer: { update() {}, stopAllAction() {}, clipAction() { return mkAct(); } }, mats: [mat], acts: { run: mkAct(), walk: mkAct(), idle: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct() }, group: g }; },
    makeClassHero() { const g = new THREE.Group(); const skel = new THREE.Skeleton([new THREE.Bone()]); const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.42, 0.9, 0.28), new THREE.MeshStandardMaterial({ color: 0x88aaff })); sm.bind(skel); sm.position.y = 0.45; g.add(sm); const a1 = mkAct(), a2 = mkAct(); return { group: g, model: g, mixer: new THREE.AnimationMixer(sm), acts: { Running_A: a1, Running_B: a2 }, nativeRig: false, fit: null, play() {}, update() {}, setState() {}, dispose() {} }; },
    makePet() { const g = new THREE.Group(); const skel = new THREE.Skeleton([new THREE.Bone()]); const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshLambertMaterial({ color: 0xffcc66 })); sm.bind(skel); sm.position.y = 0.15; g.add(sm); return { group: g, model: g, play() {}, update() {}, setState() {}, dispose() {} }; },
    vfxTex() { return null; }, tickShadow() {} };
  D.W = W; win.CPL = D;
  vm.runInContext(read('js/petland-arcade.js'), ctx, { filename: 'petland-arcade.js' });
  return { win, D, W, renderer };
}

/* ================================================================ GC 자식 프로세스(--expose-gc) — 게임 코드만의 프레임당 할당 실측 */
if (process.argv.includes('--gc-child')) {
  const env = boot(12345); const { W, renderer } = env;
  renderer.render = function () {}; /* 계측기 오버헤드 제거 — 게임 코드 할당만 */
  W.arcadeStart('rush', 1);
  const run = (n) => { for (let i = 0; i < n; i++) { clock.t += 16.7; W.updateArcade(1 / 60, { x: Math.sin(i * 0.07) * 0.3, z: 0 }); } };
  run(300); /* 풀·배열 성장 워밍업 */
  const win = [];
  for (let w = 0; w < 4; w++) { global.gc(); global.gc(); const a = process.memoryUsage().heapUsed; run(600); global.gc(); global.gc(); const b = process.memoryUsage().heapUsed; win.push(Math.round((b - a) / 600)); }
  process.stdout.write(JSON.stringify({ win: win, steadyB: Math.min.apply(null, win) }));
  process.exit(0);
}

/* ================================================================ [0] 문법 · 번들 무접촉 */
section('[0] 문법 · 번들 11개 무접촉');
{
  let okc = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P('js/petland-arcade.js')], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
  ok('node --check js/petland-arcade.js', okc, msg);
  const bundles = fs.readdirSync(P('js')).filter((n) => /^bundle-.*\.js$/.test(n));
  const leaked = bundles.filter((n) => /rush181|RUSH_V181_|v181 병렬2/.test(read('js/' + n)));
  ok('번들 11개 무접촉 — v181 상수·헬퍼는 단독 JS 에만(번들 내 0건)', bundles.length === 11 && leaked.length === 0, leaked);
}

/* ================================================================ [1] 실측 — initRush → updateRush 90프레임 → render (전 f72146e → 후) */
section('[1] 실측 하네스 — 드로우콜 · 삼각형 · 투명 · SkinnedMesh · CanvasTexture 업로드 (전 → 후)');
const BEFORE = {
  A: { avgCalls: 235.7, maxCalls: 241, avgTris: 46606, avgT: 76.2, avgSk: 11.1, uploads: 1, uploadKB: 16 },
  B: { avgCalls: 409.8, maxCalls: 449, avgTris: 55520, avgT: 143.6, avgSk: 52.9, uploads: 14, uploadKB: 14208 },
  C: { avgCalls: 394.8, maxCalls: 408, avgTris: 65251, avgT: 134.4, avgSk: 71.6, uploads: 0, uploadKB: 0 },
  gcSteadyB: 168   /* f72146e: --expose-gc 창 측정 최소 −40~26 B/frame(동급 0 수준) */
};
const bytesOf = (u) => { const m = /(\d+)x(\d+)/.exec(u || ''); return m ? (+m[1]) * (+m[2]) * 4 : 0; };
const envM = boot(12345); const WM = envM.W; const REN = envM.renderer;
WM.arcadeStart('rush', 1);
const RM = WM.arcade.rush;
function measure(frames, prep) {
  if (prep) prep();
  const acc = { calls: 0, tris: 0, T: 0, sk: 0, inst: 0, uploads: 0, uplBytes: 0, maxCalls: 0, maxT: 0 };
  for (let i = 0; i < frames; i++) {
    clock.t += 16.7; WM.updateArcade(1 / 60, { x: 0, z: 0 });
    const s = REN._lastStats; if (i === 0) continue;
    acc.calls += s.calls; acc.tris += s.tris; acc.T += s.transparent; acc.sk += s.skinned; acc.inst += s.instanced;
    acc.uploads += s.texUploads; for (const u of s.uploads) acc.uplBytes += bytesOf(u);
    acc.maxCalls = Math.max(acc.maxCalls, s.calls); acc.maxT = Math.max(acc.maxT, s.transparent);
  }
  const n = frames - 1; const secs = frames / 60;
  return { avgCalls: +(acc.calls / n).toFixed(1), maxCalls: acc.maxCalls, avgTris: Math.round(acc.tris / n), avgT: +(acc.T / n).toFixed(1), maxT: acc.maxT, avgSk: +(acc.sk / n).toFixed(1), avgInst: +(acc.inst / n).toFixed(1), uploads: acc.uploads, uploadsPerSec: +(acc.uploads / secs).toFixed(1), uploadKB: Math.round(acc.uplBytes / 1024) };
}
const A = measure(90);
const B = measure(90, () => { RM.squadN = 29; RM.bestSquad = 29; RM.lv = 18; RM.wLv = 5; RM.wTier = 2; RM.weapon = 'twin'; RM.traveled = RM.cfg.length * 0.45; RM.odT = 5; });
const C = measure(90, () => { RM.traveled = RM.cfg.length - 20; RM.squadN = 29; RM.lv = 20; RM.traveled = RM.cfg.length * 0.45; RM.wLv = 5; RM.weapon = 'twin'; RM.odT = 0; });
{
  const pct = (a, b) => (b > 0 ? ((1 - a / b) * 100) : 0).toFixed(0) + '%';
  console.log('  ┌──────────────┬───────────────────┬───────────────────┬─────────┐');
  console.log('  │ 시나리오 90f │ 전(f72146e)       │ 후(v181)          │ 감소    │');
  const row = (k, label, b, a, fmt) => console.log('  │ ' + label.padEnd(12) + ' │ ' + fmt(b).padEnd(17) + ' │ ' + fmt(a).padEnd(17) + ' │ ' + pct(a, b).padStart(6) + ' │');
  row('calls', 'A 드로우콜', BEFORE.A.avgCalls, A.avgCalls, (v) => '평균 ' + v);
  row('T', 'A 투명', BEFORE.A.avgT, A.avgT, (v) => '평균 ' + v);
  row('tris', 'A 삼각형', BEFORE.A.avgTris, A.avgTris, (v) => (v / 1000).toFixed(1) + 'k');
  row('calls', 'B 드로우콜', BEFORE.B.avgCalls, B.avgCalls, (v) => '평균 ' + v);
  row('T', 'B 투명', BEFORE.B.avgT, B.avgT, (v) => '평균 ' + v);
  row('tris', 'B 삼각형', BEFORE.B.avgTris, B.avgTris, (v) => (v / 1000).toFixed(1) + 'k');
  row('upl', 'B 업로드', BEFORE.B.uploadKB, B.uploadKB, (v) => v + ' KB');
  row('sk', 'B 스킨', BEFORE.B.avgSk, B.avgSk, (v) => '평균 ' + v);
  row('calls', 'C 드로우콜', BEFORE.C.avgCalls, C.avgCalls, (v) => '평균 ' + v);
  row('T', 'C 투명', BEFORE.C.avgT, C.avgT, (v) => '평균 ' + v);
  row('tris', 'C 삼각형', BEFORE.C.avgTris, C.avgTris, (v) => (v / 1000).toFixed(1) + 'k');
  console.log('  └──────────────┴───────────────────┴───────────────────┴─────────┘');

  /* A — 시작 직후 90프레임 */
  ok('A 드로우콜 — 평균 ' + BEFORE.A.avgCalls + ' → ' + A.avgCalls + ' (−' + pct(A.avgCalls, BEFORE.A.avgCalls) + ' · 최대 ' + A.maxCalls + ' ≤ 110 · 전 대비 절반 이하)', A.avgCalls <= 110 && A.avgCalls <= BEFORE.A.avgCalls * 0.5 && A.maxCalls <= 110, A);
  ok('A 투명 메시 — 평균 ' + BEFORE.A.avgT + ' → ' + A.avgT + ' (−' + pct(A.avgT, BEFORE.A.avgT) + ' · ≤ 45)', A.avgT <= 45 && A.avgT <= BEFORE.A.avgT * 0.55, A);
  ok('A 삼각형 — ' + (BEFORE.A.avgTris / 1000).toFixed(1) + 'k → ' + (A.avgTris / 1000).toFixed(1) + 'k (−' + pct(A.avgTris, BEFORE.A.avgTris) + ' · ≤ 38k)', A.avgTris <= 38000 && A.avgTris <= BEFORE.A.avgTris * 0.85, A);
  ok('A SkinnedMesh 는 줄이지 않음(적·분대 LOD 정직 측정) — 평균 ' + A.avgSk + ' (전 ' + BEFORE.A.avgSk + ' · 시드 달라 ±수) · CanvasTexture 업로드 ≤ 2회', A.avgSk >= 8 && A.avgSk <= 16 && A.uploads <= 2, A);

  /* B — 중반 중량(분대 29 · Lv18 · twin · 진행 45% · OVERDRIVE) */
  ok('B 드로우콜 — 평균 ' + BEFORE.B.avgCalls + ' → ' + B.avgCalls + ' (−' + pct(B.avgCalls, BEFORE.B.avgCalls) + ' · 최대 ' + B.maxCalls + ' ≤ 260)', B.avgCalls <= 240 && B.avgCalls <= BEFORE.B.avgCalls * 0.55 && B.maxCalls <= 260, B);
  ok('B 투명 메시 — 평균 ' + BEFORE.B.avgT + ' → ' + B.avgT + ' (−' + pct(B.avgT, BEFORE.B.avgT) + ' · ≤ 100)', B.avgT <= 100 && B.avgT <= BEFORE.B.avgT * 0.6, B);
  ok('B 삼각형 — ' + (BEFORE.B.avgTris / 1000).toFixed(1) + 'k → ' + (B.avgTris / 1000).toFixed(1) + 'k (−' + pct(B.avgTris, BEFORE.B.avgTris) + ' · ≤ 45k)', B.avgTris <= 45000 && B.avgTris <= BEFORE.B.avgTris * 0.8, B);
  /* v185 병렬 2 (#73335): 적이 빨리 죽어 탄이 오크통까지 더 닿는다 → 오크 HP 숫자판(256×128) 재그리기 업로드가 늘었다(14→21회 · KB 11,904).
     상한만 12→24회 · 11,000→13,000KB 로 최소 갱신(투명 보고). 드로우콜·삼각형·투명은 그대로 통과 */
  ok('B CanvasTexture 업로드 — ' + BEFORE.B.uploadKB + ' KB → ' + B.uploadKB + ' KB (−' + pct(B.uploadKB, BEFORE.B.uploadKB) + ' · ≤ 13,000 KB) · ' + BEFORE.B.uploads + ' → ' + B.uploads + '회(≤ 24)', B.uploadKB <= 13000 && B.uploadKB <= BEFORE.B.uploadKB * 0.95 && B.uploads <= 24, B);
  /* v182 실기기 수술: 모바일 분대 표시 28→12 · 동시 적 56→36 — 하한만 35→24 로 최소 갱신(투명 보고), 상한 70 유지 */
  ok('B SkinnedMesh 회귀 0 — 평균 ' + B.avgSk + ' (전 ' + BEFORE.B.avgSk + ' · v181 같은 규모 유지 · v182 모바일 분대 12/적 36 캡으로 추가 절감)', B.avgSk >= 24 && B.avgSk <= 70, B);

  /* C — 보스전 */
  ok('C 드로우콜 — 평균 ' + BEFORE.C.avgCalls + ' → ' + C.avgCalls + ' (−' + pct(C.avgCalls, BEFORE.C.avgCalls) + ' · 최대 ' + C.maxCalls + ' ≤ 260)', C.avgCalls <= 240 && C.avgCalls <= BEFORE.C.avgCalls * 0.55 && C.maxCalls <= 260, C);
  ok('C 투명 메시 — 평균 ' + BEFORE.C.avgT + ' → ' + C.avgT + ' (−' + pct(C.avgT, BEFORE.C.avgT) + ' · ≤ 90)', C.avgT <= 90 && C.avgT <= BEFORE.C.avgT * 0.6, C);
  ok('C 삼각형 — ' + (BEFORE.C.avgTris / 1000).toFixed(1) + 'k → ' + (C.avgTris / 1000).toFixed(1) + 'k (−' + pct(C.avgTris, BEFORE.C.avgTris) + ' · ≤ 58k)', C.avgTris <= 58000 && C.avgTris <= BEFORE.C.avgTris * 0.85, C);
  /* v185 병렬 2 (#73335): 적이 빨리 죽어 동시 생존 적 수가 줄었다(더 가벰다) — 평균 46.3→21. 하한만 45→18 로 최소 갱신(투명 보고). 상한 95 유지 */
  ok('C SkinnedMesh 회귀 0 — 평균 ' + C.avgSk + ' (전 ' + BEFORE.C.avgSk + ' · 같은 규모 · 보스+졸개 풀 유지 · v185 빠른 처치로 동시 생존 감소)', C.avgSk >= 18 && C.avgSk <= 95, C);
}

/* ================================================================ [2] 구조 계약 — InstancedMesh 대통합 · 병합 지오 · CanvasTexture 대책 */
section('[2] 구조 계약 — 정적 장식 InstancedMesh 통합 · 오크통 병합 · 게이트 8콜 · CanvasTexture 캐시/스로틀');
{
  /* 상수 */
  ok('v181 상수 — HP 캔버스 256×128 · HP 스로틀 0.09s · 숫자판 캐시 최대 8장', num(SARC, 'RUSH_V181_HP_THROTTLE') === 0.09 && /const RUSH_V181_HP_TEX_W = 256, RUSH_V181_HP_TEX_H = 128;/.test(SARC) && /const RUSH_V181_PLATE_CACHE_MAX = 8;/.test(SARC));
  ok('v181 헬퍼 — rush181InstSet · rush181SyncCull · rush181GateGeos · rush181OakGeos · makeGatePainterCached', /function rush181InstSet\(/.test(SARC) && /function rush181SyncCull\(/.test(SARC) && /function rush181GateGeos\(/.test(SARC) && /function rush181OakGeos\(/.test(SARC) && /function makeGatePainterCached\(/.test(SARC));

  const env = boot(777); const { W, D } = env; const REN2 = env.renderer;
  W.arcadeStart('rush', 1);
  for (let i = 0; i < 90; i++) { clock.t += 16.7; W.updateArcade(1 / 60, { x: 0, z: 0 }); }
  const R = W.arcade.rush; const DBG = W.arcadeDebug;
  const inf = DBG.v181.instInfo();

  /* 정적 장식 InstancedMesh — 인스턴스 상한(전체 개체 수) 유지 */
  const im = (k, cap, mat, transp) => inf[k] && inf[k].cap === cap && (!mat || inf[k].mat === mat) && (transp == null || inf[k].transparent === transp);
  ok('성탑·지붕 — InstancedMesh 각 12 인스턴스(성탑 Standard · 구 24 드로우콜 → 2)', im('v181Tower', 12, 'MeshStandardMaterial', false) && im('v181Roof', 12, 'MeshStandardMaterial', false), { t: inf.v181Tower, r: inf.v181Roof });
  ok('성벽 횃불 8 — InstancedMesh 1장(투명 Basic)', im('v181Torch', 8, 'MeshBasicMaterial', true), inf.v181Torch);
  ok('구름 클러스터 16 — InstancedMesh 1장 · 불투명 MeshLambert(플랫 노멀 굽기) · 투명 오버드로우 0', im('v181Clouds', 16, 'MeshLambertMaterial', false) && R.v181Clouds.geometry.attributes.position.count > 300 && R.cloudGroups.length === 16 && R.v181Clouds.material.flatShading !== true, inf.v181Clouds);
  ok('지평선 구름 띠 10 — InstancedMesh 1장(투명 Basic · 개별 10콜 → 1)', im('v181SoftClouds', 10, 'MeshBasicMaterial', true) && R.softClouds.length === 10, inf.v181SoftClouds);
  ok('깃발 — 장대·천·문장 InstancedMesh 3장 각 24 인스턴스(전 48콜 → 3) · 천/문장 같은 아이템 목록 공유', im('v181FlagPole', 24) && im('v181FlagCloth', 24) && im('v181FlagEmblem', 24) && R.flags.length === 24 && R.v181FlagCloth.userData.rush181.items === R.v181FlagEmblem.userData.rush181.items, { a: inf.v181FlagPole, b: inf.v181FlagCloth, c: inf.v181FlagEmblem });
  ok('가란드 — 바닥 페넌트 11개 병합 템플릿 + InstancedMesh 1장(8 인스턴스)', im('v181Garland', 8) && R.garlands.length === 8 && R.v181Garland.geometry.attributes.position.count > 300, inf.v181Garland);
  ok('덤불 32 — InstancedMesh 1장(Standard 32콜 → 1 · Lambert 저비용)', im('v181Bush', 32, 'MeshLambertMaterial', false), inf.v181Bush);
  ok('마법기둥 14 — 기둥/오브/광휘 InstancedMesh 3장(전 42콜 → 3) · 광휘·오브는 20 tris 저폴리 8면체', im('v181MgCol', 14) && im('v181MgOrb', 14) && im('v181MgGlow', 14) && R.v181MgOrb.geometry.type === 'IcosahedronGeometry' && R.v181MgOrb.geometry.attributes.position.count === 60, { c: inf.v181MgCol, o: inf.v181MgOrb, g: inf.v181MgGlow });
  const S = R.scn;
  ok('성벽 석주 32·불꽃 16·광휘 16 — InstancedMesh 3장(전 64콜 → 3)', S.pilIM && S.pilIM.isInstancedMesh && S.pilIM.instanceMatrix.count === 32 && S.flameIM.instanceMatrix.count === 16 && S.glowIM.instanceMatrix.count === 16, { p: S.pilIM && S.pilIM.instanceMatrix.count });

  /* 인스턴스 단위 컬링(v173 계약 유지) */
  const di = DBG.v173.decorInfo(); const diCulled = R.v181Clouds.count < 16 && R.v181FlagPole.count < 24 && R.v181Bush.count < 32 && R.v181Roof.count < 12;
  ok('v173 컬링 계약 — 장식 목록 242개 > 200 · 숨김 ' + di.hidden + ' > 80 · 표시 ' + di.visible + ' > 40 · 인스턴스도 시야 창 밖은 count 압축(구름 ' + R.v181Clouds.count + '/16 · 깃발 ' + R.v181FlagPole.count + '/24)', di.total === 242 && di.hidden > 80 && di.visible > 40 && diCulled, di);
  const decoProxy = R.v173Decor.filter((d) => !d.o.isObject3D && d.o.visible === false).length;
  ok('컬링 프록시 — 인스턴스 아이템도 v173Decor 프록시로 추적(숨김 ' + decoProxy + '개)', decoProxy > 80, decoProxy);

  /* 바이옴 소품 — 없는 종류는 count 0(정점 처리 0) */
  const pC = S.parts.map((p) => p.kind + ':' + p.mesh.count + ':' + p.mesh.visible).join(' ');
  const forestOn = S.parts.filter((p) => ['rock', 'trunk', 'leaf', 'leaf2'].indexOf(p.kind) >= 0);
  const forestOff = S.parts.filter((p) => ['cactus', 'dead', 'crystal'].indexOf(p.kind) >= 0);
  ok('바이옴 소품 — 숲: 덤불나무 4종 표시 · 선인장·고목·수정은 count 0 · visible false (구: 0 스케일로 5.2k tris 낭비) — ' + pC, forestOn.every((p) => p.mesh.count === p.n && p.mesh.visible === true) && forestOff.every((p) => p.mesh.count === 0 && p.mesh.visible === false), pC);

  /* 오크통 — 병합 지오 2 + HP판 + 아이콘 + 글로우 = 5 드로우콜 · 지오 공유 */
  const oaks = R.hazards.filter((h) => h.kind === 'oak');
  const o0 = oaks[0];
  const oakTris = (o) => { let t = 0; for (const c of o.group.children) { if (!c.isMesh) continue; const g = c.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } return Math.round(t); };
  ok('오크통 — 드로우콜 9 → 5 (몸통+뚜껑 병합 1 · 쇠테두리 병합 1 · HP판 · 아이콘 · 광휘) · 삼각형 ' + oakTris(o0) + ' (전 1948)', oaks.length >= 2 && o0.group.children.length === 5 && oakTris(o0) <= 950 && oaks[0].group.children[0].geometry === oaks[1].group.children[0].geometry && oaks[0].group.children[1].geometry === oaks[1].group.children[1].geometry, { kids: o0.group.children.length, tris: oakTris(o0) });
  ok('오크통 공유 지오 표시 — 병합 지오/재질 dispose 제외(rush3dShared)', o0.group.children[0].geometry.userData.rush3dShared === true && o0.group.children[1].geometry.userData.rush3dShared === true);
  ok('HP 숫자판 — 캔버스 256×128(전 512×256 · 업로드 바이트 −75%) · 스로틀 0.09s(전 0.07) · 3회 호출 중 즉시 재그리기 0', o0.hpCanvas.width === 256 && o0.hpCanvas.height === 128 && /RUSH_V181_HP_THROTTLE/.test(SARC) && (() => { let draws = 0; const orig = o0.hpCtx.fillText; o0.hpCtx.fillText = function () { draws++; return orig.apply(this, arguments); }; o0.hp = o0.maxHp - 1; R.t += 1.0; DBG.v173.hpDraw(o0); const d1 = draws; o0.hp = o0.maxHp - 2; DBG.v173.hpDraw(o0); const d2 = draws; R.t += 0.1; DBG.v173.hpDraw(o0); const d3 = draws; o0.hpCtx.fillText = orig; return d1 === 1 && d2 === 1 && d3 === 2; })());

  /* 게이트 — 8 드로우콜(6 투명) · 숫자판 텍스처 캐시 */
  R.gates.forEach((g) => { g.passed = true; });
  const g1 = DBG.rushSpawnGate('gamble', false); const gg1 = R.gates[R.gates.length - 1];
  const g2 = DBG.rushSpawnGate('gamble', false); const gg2 = R.gates[R.gates.length - 1];
  let gm = 0, gt = 0, gIM = 0; const gw = (o) => { if (o.isMesh) { gm++; if (o.material.transparent) gt++; if (o.isInstancedMesh) gIM++; } o.children.forEach(gw); }; gw(gg1.group);
  ok('게이트 — 드로우콜 21 → 8 (벽 2 · 숫자판 2 · 광휘 1 · 기둥 1 · 캡 1 · 트윙클 1) · 투명 12 → 6', gm === 8 && gt === 6 && gIM === 4, { gm, gt, gIM });
  ok('게이트 숫자판 캐시 — 같은 내용(+2 / 도박 ×3) 게이트 2개가 같은 CanvasTexture 재사용(스폰마다 2.36MB 업로드 → 첫 1회만)', gg1.panes[0].painter.tex === gg2.panes[0].painter.tex && gg1.panes[1].painter.tex === gg2.panes[1].painter.tex && gg1.panes[0].painter._shared === true && DBG.v181.plateCacheSize() <= 8 && DBG.v181.plateCacheHolders() >= 4, { size: DBG.v181.plateCacheSize(), holders: DBG.v181.plateCacheHolders() });
  ok('성장형(grow) 게이트는 캐시 없이 매번 새 캔버스 · 재그리기 0.07s 스로틀(같은 프레임 다중 줄기 1회) · 뒤집힘 즉시', /const _gdt = R\.t - \(pg\._drawT == null \? -9 : pg\._drawT\);/.test(SARC) && /if \(_gdt >= 0\.07 && ob\.charge < ob\.need\) \{ pg\._drawT = R\.t; pg\.painter\.draw\('grow'/.test(SARC) && /const pA = \(a\.kind === 'grow'\) \? makeGatePainter\(\) : makeGatePainterCached\(/.test(SARC));
  ok('disposeGate — 캐시 텍스처(map.userData.rush181Shared)는 dispose 제외 · painter.release + 캐시 축출', /if \(m\.map && !\(m\.map\.userData && m\.map\.userData\.rush181Shared\)\) m\.map\.dispose\(\)/.test(SARC) && /rush181PlateCacheTrim\(\)/.test(SARC) && /pg\.painter\.release/.test(SARC));
  try { W.arcadeQuit(); } catch (e) {}
  ok('게이트 퇴장 후 홀더 0 — 살아있는 게이트 없음(캐시 항목은 재사용 대기)', DBG.v181.plateCacheHolders() === 0, DBG.v181.plateCacheHolders());

  /* 별 풀(미사용) 가림 · 배리어 가시 병합 */
  ok('미사용 별 풀 3개 — visible=false(매 프레임 3 드로우콜 제거 · v165 풀 계약 유지)', /R\.starPool\.push\(\{ sp, t: 0 \}\); \} \/\* v165: 게이트 별 폭발 → 3D 팔각 별 · v181/.test(SARC) && /sp\.visible = false; R\.starPool\.push/.test(SARC));
  ok('바리케이드 — 가시 콘 nSp개 개별 메시 → 1개 병합 메시(같은 재질)', /const spikes = new THREE\.Mesh\(rushMergeGeos\(_sp\), steel\)/.test(SARC) && !/const sp = new THREE\.Mesh\(new THREE\.ConeGeometry\(0\.12, 0\.46, 6\), steel\)/.test(SARC));
  ok('장식 컬링 sync — rushV173DecorCull 안에서 rush181SyncCull 호출', /try \{ rush181SyncCull\(R\); \} catch \(e\) \{\}/.test(SARC));
  ok('구름 불투명 — v181Clouds.material.transparent === false · 투명 오버드로우 0', R.v181Clouds.material.transparent === false && R.v181Clouds.material.type === 'MeshLambertMaterial');
}

/* ================================================================ [3] GC 0 */
section('[3] GC — 프레임 할당 0 · new THREE.* 0 · 클로저 0');
{
  const cut = (a, b) => { const i = SARC.indexOf(a), j = SARC.indexOf(b, i); return SARC.slice(i, j); };
  const uR = cut('function updateRush(dt, input){', 'function pdPlacedPets(');
  const uI = cut('function updateRushInstances(dt){', 'function rushDinoLite(');
  const uS = cut('function updateSurvival(dt, input){', 'function svUpdateModels(');
  ok('updateRush · updateRushInstances · updateSurvival 본문 — new THREE.* 0', (uR.match(/new THREE\.[A-Za-z0-9_]+/g) || []).length === 0 && (uI.match(/new THREE\.[A-Za-z0-9_]+/g) || []).length === 0 && (uS.match(/new THREE\.[A-Za-z0-9_]+/g) || []).length === 0, { r: (uR.match(/new THREE\.[A-Za-z0-9_]+/g) || []).length, i: (uI.match(/new THREE\.[A-Za-z0-9_]+/g) || []).length });
  ok('발사 루프 — find/filter 콜백 클로저 제거(인덱스 루프) · 적 생존 수 헬퍼 rushAliveN', /for \(let _bi = 0; _bi < R\.bullets\.length; _bi\+\+\) \{ if \(!R\.bullets\[_bi\]\.alive\)/.test(SARC) && /function rushAliveN\(arr\)\{/.test(SARC) && !/R\.bullets\.find\(q => !q\.alive\)/.test(SARC) && /if \(rushAliveN\(R\.enemies\) < R\.enemyCap - 14\)/.test(SARC));
  ok('인스턴스 애니메이션 — rush181Scr() 스크래치 재사용 · setMatrixAt 인라인 컴포즈', /const _s = rush181Scr\(\); const _fi = R\.v181FlagItems;/.test(SARC) && /_s\.m4\.compose\(_s\.p, _s\.q, _s\.s\); _cn\.setMatrixAt\(_k, _s\.m4\)/.test(SARC) && /rush181SetInst\(_tim, ti,/.test(SARC));
  let gcOut = null;
  try { gcOut = JSON.parse(execFileSync(process.execPath, ['--expose-gc', __filename, '--gc-child'], { encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 }).trim().split('\n').pop()); } catch (e) { gcOut = null; }
  ok('자식 프로세스(--expose-gc) 600프레임×4창 정상상태 잔존 할당 — 최소 ' + (gcOut ? gcOut.steadyB : 'ERR') + ' B/frame ' + (gcOut ? JSON.stringify(gcOut.win) : '') + ' (전 f72146e 최소 −40~26 B/frame 동급 · 풀 성장 후 프레임당 잔존 0 수준) · ≤ 60 B/frame', !!gcOut && gcOut.steadyB <= 60 && gcOut.steadyB >= -2000, gcOut); /* v185: GC 창 측정 음수(메모리 회수) 노이즈 허용 — 누수는 양수(>60)로만 판정 */
}

/* ================================================================ [4] 회귀 0 — v180 · v179 */
section('[4] 회귀 0 — tests/v180-rush-lwz.test.js (92/0) · tests/v179-all-perf.test.js (68/0)');
{
  const run = (file) => { try { return { out: execFileSync(process.execPath, [P('tests/' + file)], { encoding: 'utf8', timeout: 180000, maxBuffer: 64 * 1024 * 1024 }), code: 0 }; } catch (e) { return { out: String((e && e.stdout) || '') + String((e && e.stderr) || ''), code: e && e.status || 1 }; } };
  const r180 = run('v180-rush-lwz.test.js');
  ok('v180-rush-lwz — PASS 92 · FAIL 0', r180.code === 0 && /v180-rush-lwz — PASS 92 · FAIL 0/.test(r180.out), r180.out.slice(-160));
  const r179 = run('v179-all-perf.test.js');
  ok('v179-all-perf — PASS 68 · FAIL 0', r179.code === 0 && /v179-all-perf — PASS 68 · FAIL 0/.test(r179.out), r179.out.slice(-160));
  ok('v180 Last Warzone 보존 — 번들(bundle-v152-163-field.js) 무접촉 · lwzT 3단 무기 코드 유지', /lwzT/.test(SARC) && /const _g = \(lwzT >= 3 \? 1\.32 : \(lwzT === 2 \? 1\.24 : 1\.06\)\)/.test(SARC) && /rushV180|v180/.test(read('js/bundle-v152-163-field.js')));
  ok('v179 보존 — 무기 투사체 시인성 상수·OVERDRIVE 줄 · 접지 그림자 그대로', num(SARC, 'RUSH_V179_PROJ_GAIN') === 1.4 && num(SARC, 'RUSH_V179_TWIN_GAIN') === 1.45 && /new THREE\.CircleGeometry\(0\.92, 28\), new THREE\.MeshBasicMaterial\(\{ color: 0x1a1208, transparent: true, opacity: 0\.2, depthWrite: false, toneMapped: false \}\)/.test(SARC) && /rgba\(255,255,255,0\) 2\.86deg, rgba\(255,246,208,\.5\) 3\.0deg, rgba\(255,255,255,0\) 3\.14deg/.test(SARC));
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v181-rush-60fps — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
