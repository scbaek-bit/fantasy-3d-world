/* v182 병렬 3 — #72663 · #72701 실기기 <10fps 극한 경량화 + 실시간 진단 FPS 배지
   실행: node tests/v182-real-60fps.test.js  (순수 Node + 실제 THREE r149 VM 하네스 · Playwright/Chromium/스크린샷 0)
   [0] 문법 · 배선 — js/petland-arcade.js · js/petland-v182-fps-hud.js · index.html · 번들 11개(v182 마커 0)
   [1] 실기기 하네스 실측 (모바일 412×915 DPR 2.625 · 실제 THREE r149 · 시드 12345):
       전(c0bd91b=v181) → 후(v182): DPR · 픽셀 면적 · 드로우콜 · SkinnedMesh 가시 수 · skeleton.update(CPU 뼈대 갱신) · mixer.update · squadDrawn · enemyCap
   [2] 모바일 극한 감축 계약 — 분대 표시 28→12(숫자·전투력 동일) · 적 56→36/호위 48→30 · mixer 10Hz · z<-28 정지 자세
   [3] 모바일 DPR 1.0 고정 + perfTier 0→1→2 자동 경량화 (22ms 초과 · 파티클 50%/25% · 장식 시야 축소 · 쾄속 회복 · 하한 1.0)
   [4] 실시간 진단 FPS 배지 — 1줄 11px(12fps · 83ms · dc82 · tri46.3k · sm2 · dpr1.0 · t1) · 우하단 · pointer-events none · blur/text-stroke 0 · 250ms · 3탭 토글 · 모바일 2D/아쿠아 DPR 1.0 가드
   [5] <10fps 실기기 범인 제거 — arcade-play.css mg-exclusive drop-shadow→none(184) · infinite→paused(128) · 숨김 36ID · getError 0 · 프레임당 render 1회 · 모바일 shadowMap OFF · 성장형 게이트 텍스처 스로틀
   [6] rAF/dt 안전망 — 전 미니게임 루프 0.05s 클램프 · 신규 setInterval/MutationObserver/shadowBlur 0
   [7] 회귀 0 — v181-rush-60fps · v180-rush-lwz · v179-all-perf · v175-text-audit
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
const HUD = read('js/petland-v182-fps-hud.js');
const HUD_CODE = HUD.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');
const CSSPLAY = read('arcade-play.css');
const THREE = require(P('lib/three.min.js'));
const num = (src, name) => { const m = new RegExp('const ' + name + ' = (-?[0-9.]+)').exec(src); return m ? +m[1] : NaN; };

/* ================================================================ 실제 THREE r149 하네스 (원문 VM 부팅 + 가짜 WebGLRenderer 실측) */
function makeCtx() {
  const grad = () => ({ addColorStop() {} });
  return {
    canvas: null, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineJoin: 'miter', lineCap: 'butt', font: '', textAlign: 'start', textBaseline: 'alphabetic', globalCompositeOperation: 'source-over', shadowColor: 'transparent', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, globalAlpha: 1,
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, rect() {}, fill() {}, stroke() {}, clip() {}, translate() {}, rotate() {}, scale() {}, setTransform() {}, transform() {}, resetTransform() {}, fillRect() {}, strokeRect() {}, clearRect() {}, fillText() {}, strokeText() {}, drawImage() {},
    measureText(t) { return { width: String(t == null ? '' : t).length * 10 }; }, createLinearGradient: grad, createRadialGradient: grad, createPattern() { return null; }, getImageData() { return { data: new Uint8ClampedArray(4) }; }, putImageData() {}
  };
}
function makeEl(tag) {
  if (String(tag).toLowerCase() === 'canvas') {
    const cv = { width: 300, height: 150, style: {}, tagName: 'CANVAS', children: [], dataset: {}, attributes: {}, innerHTML: '', textContent: '', id: '', className: '',
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      getContext() { if (!this._ctx) { this._ctx = makeCtx(); this._ctx.canvas = this; } return this._ctx; }, toDataURL() { return 'data:,'; }, addEventListener() {}, appendChild() {}, removeChild() {}, remove() {}, setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
    return cv;
  }
  return { tagName: String(tag || 'div').toUpperCase(), children: [], style: {}, dataset: {}, attributes: {}, innerHTML: '', textContent: '', className: '', id: '', width: 0, height: 0,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    appendChild(c) { this.children.push(c); return c; }, removeChild() {}, remove() {}, setAttribute() {}, getAttribute() { return null; }, removeAttribute() {},
    addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; }, querySelector() { return null; }, querySelectorAll() { return []; }, getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844 }; }, focus() {}, blur() {}, click() {}, insertAdjacentHTML() {}, getContext() { return null; } };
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
  const st = { calls: 0, tris: 0, transparent: 0, skinned: 0, skelUpd: 0, instanced: 0, instances: 0, texUploads: 0, uploads: [] };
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
          if (o.isInstancedMesh) { st.instanced++; st.instances += n; }
          /* 실제 r149 WebGLRenderer: 가시 SkinnedMesh 마다 skeleton.update() 1회(CPU 뼈대 행렬 갱신) */
          if (o.isSkinnedMesh) { st.skinned++; try { if (o.skeleton && o.skeleton.update) { o.skeleton.update(); st.skelUpd++; } } catch (e) {} }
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
  const rr = { domElement: makeEl('canvas'), outputEncoding: 0, toneMapping: 0, toneMappingExposure: 1, shadowMap: { enabled: false, autoUpdate: true, type: 2, needsUpdate: false },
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
    monClone() { const g = new THREE.Group(); const mat = new THREE.MeshLambertMaterial({ color: 0xff8844 }); const skel = new THREE.Skeleton([new THREE.Bone()]); const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.5, 0.8, 0.4), mat); sm.bind(skel); sm.position.y = 0.4; g.add(sm); return { model: g, mixer: { update() {}, stopAllAction() {}, clipAction() { return mkAct(); } }, mats: [mat], acts: { run: mkAct(), walk: mkAct(), idle: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct() }, group: g }; },
    makeClassHero() { const g = new THREE.Group(); const skel = new THREE.Skeleton([new THREE.Bone()]); const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.42, 0.9, 0.28), new THREE.MeshStandardMaterial({ color: 0x88aaff })); sm.bind(skel); sm.position.y = 0.45; g.add(sm); const a1 = mkAct(), a2 = mkAct(); return { group: g, model: g, mixer: new THREE.AnimationMixer(sm), acts: { Running_A: a1, Running_B: a2 }, nativeRig: false, fit: null, play() {}, update() {}, setState() {}, dispose() {} }; },
    makePet() { const g = new THREE.Group(); const skel = new THREE.Skeleton([new THREE.Bone()]); const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshLambertMaterial({ color: 0xffcc66 })); sm.bind(skel); sm.position.y = 0.15; g.add(sm); return { group: g, model: g, play() {}, update() {}, setState() {}, dispose() {} }; },
    vfxTex() { return null; }, tickShadow() {} };
  D.W = W; win.CPL = D;
  /* mixer.update 호출 수(CPU 뼈대 애니메이션 갱신) 계측 주입 */
  const mc = { calls: 0 };
  const wrapMixer = (mx) => { if (!mx || mx.__c182) return mx; mx.__c182 = true; const orig = mx.update ? mx.update.bind(mx) : function () {}; mx.update = function (dt) { mc.calls++; return orig(dt); }; return mx; };
  const _mon = W.monClone; W.monClone = function () { const r = _mon.apply(W, arguments); if (r && r.mixer) wrapMixer(r.mixer); return r; };
  const _hero = W.makeClassHero; W.makeClassHero = function () { const r = _hero.apply(W, arguments); if (r && r.mixer) wrapMixer(r.mixer); return r; };
  const _pet = W.makePet; W.makePet = function () { const r = _pet.apply(W, arguments); if (r && r.mixer) wrapMixer(r.mixer); return r; };
  vm.runInContext(read('js/petland-arcade.js'), ctx, { filename: 'petland-arcade.js' });
  return { win, D, W, renderer, mc };
}

/* ================================================================ [0] 문법 · 배선 */
section('[0] 문법 · 배선 — petland-arcade.js · petland-v182-fps-hud.js · index.html · 번들 무접촉');
{
  for (const f of ['js/petland-arcade.js', 'js/petland-v182-fps-hud.js', 'js/petland-v106-games.js', 'js/petland-v108-aqua3d.js']) {
    let okc = true, msg = '';
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
    ok('node --check ' + f, okc, msg);
  }
  const bundles = fs.readdirSync(P('js')).filter((n) => /^bundle-.*\.js$/.test(n));
  const leaked = bundles.filter((n) => /RUSH_V182_|rush182|v182 병렬|__v182AquaDpr/.test(read('js/' + n)));
  ok('번들 11개 무접촉 — v182 상수·헬퍼는 단독 JS 에만(번들 내 0건)', bundles.length === 11 && leaked.length === 0, leaked);
  ok('index.html — petland-v182-fps-hud.js <script> 정확히 1줄(?v=185)', (HTML.match(/<script src="js\/petland-v182-fps-hud\.js\?v=185"><\/script>/g) || []).length === 1);
  ok('신규 모듈 — 저장/네트워크/setInterval/MutationObserver/shadowBlur 0 (주석 제외 코드)', HUD.length > 4000 && !/localStorage|sessionStorage|fetch\(|XMLHttpRequest|setInterval\(|MutationObserver|shadowBlur\s*=/.test(HUD_CODE));
}

/* ================================================================ [1] 실기기 하네스 실측 전 → 후 */
section('[1] 실기기 하네스 실측 — 모바일 412×915 DPR 2.625 · 실제 THREE r149 · 시드 12345 (전 c0bd91b=v181 → 후 v182)');
const BEFORE = {
  A: { dpr: 1.5, pixArea: 848205, avgCalls: 81.8, avgTris: 34776, avgT: 34.2, avgSk: 10.3, avgSkelUpd: 10.3, avgMixer: 0.3, squadDrawn: 0, enemyCap: 56 },
  B: { dpr: 1.5, pixArea: 848205, avgCalls: 182.5, avgTris: 39610, avgT: 76.6, avgSk: 49.0, avgSkelUpd: 49.0, avgMixer: 3.4, maxMixer: 20, squadDrawn: 28, enemyCap: 56, avgFar: 14.5, avgNear: 2.4 },
  C: { dpr: 1.5, pixArea: 848205, avgCalls: 185.6, avgTris: 47758, avgT: 68.2, avgSk: 67.5, avgSkelUpd: 67.5, avgMixer: 1.5, maxMixer: 16, squadDrawn: 28, enemyCap: 56, avgFar: 17.3, avgNear: 20 }
};
const envM = boot(12345); const WM = envM.W; const REN = envM.renderer; const MC = envM.mc;
WM.arcadeStart('rush', 1);
const RM = WM.arcade.rush;
function measure(frames, prep) {
  if (prep) prep();
  const acc = { calls: 0, tris: 0, T: 0, sk: 0, skel: 0, mx: 0, inst: 0, far: 0, near: 0, maxCalls: 0, maxT: 0, maxMixer: 0 };
  for (let i = 0; i < frames; i++) {
    MC.calls = 0; clock.t += 16.7; WM.updateArcade(1 / 60, { x: 0, z: 0 });
    const s = REN._lastStats; if (i === 0) continue;
    acc.calls += s.calls; acc.tris += s.tris; acc.T += s.transparent; acc.sk += s.skinned; acc.skel += s.skelUpd; acc.mx += MC.calls; acc.inst += s.instanced;
    acc.maxCalls = Math.max(acc.maxCalls, s.calls); acc.maxT = Math.max(acc.maxT, s.transparent); acc.maxMixer = Math.max(acc.maxMixer, MC.calls);
    let far = 0, near = 0; for (const e of RM.enemies) { if (!e.alive) continue; if (e.z < -28) far++; else near++; }
    acc.far += far; acc.near += near;
  }
  const n = frames - 1; const pr = REN.getPixelRatio();
  return { dpr: +pr.toFixed(2), pixArea: Math.round(412 * 915 * pr * pr), avgCalls: +(acc.calls / n).toFixed(1), maxCalls: acc.maxCalls, avgTris: Math.round(acc.tris / n), avgT: +(acc.T / n).toFixed(1), maxT: acc.maxT,
    avgSk: +(acc.sk / n).toFixed(1), avgSkelUpd: +(acc.skel / n).toFixed(1), avgMixer: +(acc.mx / n).toFixed(1), maxMixer: acc.maxMixer, avgInst: +(acc.inst / n).toFixed(1),
    avgFar: +(acc.far / n).toFixed(1), avgNear: +(acc.near / n).toFixed(1), squadDrawn: RM._squadDrawn || 0, enemyCap: RM.enemyCap || 0 };
}
let A, B, C;
{
  A = measure(90);
  B = measure(90, () => { RM.squadN = 29; RM.bestSquad = 29; RM.lv = 18; RM.wLv = 5; RM.wTier = 2; RM.weapon = 'twin'; RM.traveled = RM.cfg.length * 0.45; RM.odT = 5; });
  C = measure(90, () => { RM.traveled = RM.cfg.length - 20; RM.squadN = 29; RM.lv = 20; RM.traveled = RM.cfg.length * 0.45; RM.wLv = 5; RM.weapon = 'twin'; RM.odT = 0; });
  const pct = (a, b) => (b > 0 ? ((1 - a / b) * 100).toFixed(0) : '0') + '%';
  console.log('  ┌──────────────┬──────────────────┬──────────────────┬─────────┐');
  console.log('  │ 시나리오 90f │ 전(v181)         │ 후(v182)         │ 감소    │');
  const row = (l, b, a, fmt) => console.log('  │ ' + l.padEnd(12) + ' │ ' + fmt(b).padEnd(16) + ' │ ' + fmt(a).padEnd(16) + ' │ ' + pct(a, b).padStart(6) + ' │');
  row('DPR', BEFORE.B.dpr, B.dpr, (v) => '×' + (+v).toFixed(2));
  row('픽셀 면적', BEFORE.B.pixArea, B.pixArea, (v) => (v / 1000).toFixed(0) + 'k px');
  row('B 드로우콜', BEFORE.B.avgCalls, B.avgCalls, (v) => '평균 ' + v);
  row('B SkinnedMesh', BEFORE.B.avgSk, B.avgSk, (v) => '평균 ' + v);
  row('B 뼈대 갱신', BEFORE.B.avgSkelUpd, B.avgSkelUpd, (v) => '평균 ' + v);
  row('B mixer.update', BEFORE.B.avgMixer, B.avgMixer, (v) => '평균 ' + v);
  row('C 드로우콜', BEFORE.C.avgCalls, C.avgCalls, (v) => '평균 ' + v);
  row('C SkinnedMesh', BEFORE.C.avgSk, C.avgSk, (v) => '평균 ' + v);
  row('C 뼈대 갱신', BEFORE.C.avgSkelUpd, C.avgSkelUpd, (v) => '평균 ' + v);
  row('C mixer.update', BEFORE.C.avgMixer, C.avgMixer, (v) => '평균 ' + v);
  console.log('  └──────────────┴──────────────────┴──────────────────┴─────────┘');

  ok('모바일 DPR v185 자동 상한 1.5 유지 (A·B·C 모두 ' + A.dpr + ' · 전 ' + BEFORE.B.dpr + ')', A.dpr === 1.5 && B.dpr === 1.5 && C.dpr === 1.5);
  ok('픽셀 면적 ' + BEFORE.B.pixArea + ' → ' + B.pixArea + ' (v185: DPR 1.5 복원 · 전×1.0)', B.pixArea === 848205 && B.pixArea <= BEFORE.B.pixArea, B.pixArea);
  ok('B SkinnedMesh 가시 ' + BEFORE.B.avgSk + ' → ' + B.avgSk + ' (−' + pct(B.avgSk, BEFORE.B.avgSk) + ' · ≤ 36) · 분대 표시 28→' + B.squadDrawn + ' · 적 상한 56→' + B.enemyCap, B.avgSk <= 36 && B.avgSk <= BEFORE.B.avgSk * 0.72 && B.squadDrawn === 12 && B.enemyCap === 36, B);
  ok('B CPU 뼈대 갱신(skeleton.update) ' + BEFORE.B.avgSkelUpd + ' → ' + B.avgSkelUpd + ' (−' + pct(B.avgSkelUpd, BEFORE.B.avgSkelUpd) + ' · = 가시 SkinnedMesh 수)', B.avgSkelUpd <= 36 && B.avgSkelUpd === B.avgSk, B);
  ok('B mixer.update ' + BEFORE.B.avgMixer + ' → ' + B.avgMixer + ' (−' + pct(B.avgMixer, BEFORE.B.avgMixer) + ' · 최대 ' + B.maxMixer + ' ≤ 10)', B.avgMixer <= BEFORE.B.avgMixer * 0.5 && B.maxMixer <= 10, B);
  ok('B 드로우콜 ' + BEFORE.B.avgCalls + ' → ' + B.avgCalls + ' (−' + pct(B.avgCalls, BEFORE.B.avgCalls) + ' · ≤ 180)', B.avgCalls <= BEFORE.B.avgCalls * 0.95 && B.avgCalls <= 180, B);
  ok('B 삼각형·투명 회귀 0 — ' + (B.avgTris / 1000).toFixed(1) + 'k / 투명 ' + B.avgT + ' (전 39.6k / 76.6)', B.avgTris <= 42000 && B.avgT <= 100, B);
  ok('C SkinnedMesh 가시 ' + BEFORE.C.avgSk + ' → ' + C.avgSk + ' (−' + pct(C.avgSk, BEFORE.C.avgSk) + ' · ≤ 50) · 뼈대 갱신 ' + C.avgSkelUpd, C.avgSk <= 50 && C.avgSk <= BEFORE.C.avgSk * 0.72 && C.avgSkelUpd === C.avgSk, C);
  ok('C mixer.update ' + BEFORE.C.avgMixer + ' → ' + C.avgMixer + ' (최대 ' + C.maxMixer + ' ≤ 10) · 드로우콜 ' + BEFORE.C.avgCalls + ' → ' + C.avgCalls + ' (−' + pct(C.avgCalls, BEFORE.C.avgCalls) + ')', C.avgMixer <= BEFORE.C.avgMixer * 0.5 && C.maxMixer <= 10 && C.avgCalls <= BEFORE.C.avgCalls * 0.95 && C.avgCalls <= 180, C);
  ok('모바일 적 상한 — B·C 모두 enemyCap ' + C.enemyCap + ' (전 56)', B.enemyCap === 36 && C.enemyCap === 36 && RM.escortCap === 30);
}

/* ================================================================ [2] 모바일 극한 감축 계약 */
section('[2] 모바일 극한 감축 계약 — visCap 12(숫자·전투력 동일) · 적 36/30 · mixer 10Hz · z<-28 정지 자세');
{
  ok('상수 — 모바일 분대 12 · 적 36 · 호위 30 · mixer 0.1s · 먼 적 -28 · DPR 1.0 · 22ms · 파티클 [1,0.5,0.25] · 장식 near[14,8,2]/far[-82,-72,-60]',
    num(SARC, 'RUSH_V182_MOBILE_SQUAD_VIS_CAP') === 12 && num(SARC, 'RUSH_V182_MOBILE_ENEMY_CAP') === 36 && num(SARC, 'RUSH_V182_MOBILE_ESCORT_CAP') === 30 &&
    num(SARC, 'RUSH_V182_ENEMY_ANIM_STEP') === 0.1 && num(SARC, 'RUSH_V182_FAR_Z') === -28 && num(SARC, 'RUSH_V182_MOBILE_DPR') === 1.0 &&
    num(SARC, 'RUSH_V182_SLOW_MS') === 22 && /const RUSH_V182_PARTICLE_K = \[1, 0\.5, 0\.25\];/.test(SARC) &&
    /const RUSH_V182_DECOR_NEAR = \[14, 8, 2\];/.test(SARC) && /const RUSH_V182_DECOR_FAR = \[-82, -72, -60\];/.test(SARC));
  const env = boot(555); const { W } = env; const DBG = W.arcadeDebug;
  W.arcadeStart('rush', 1);
  for (let i = 0; i < 30; i++) { clock.t += 16.7; W.updateArcade(1 / 60, { x: 0, z: 0 }); }
  const R = W.arcade.rush;
  ok('모바일 — visCap 12 · RUSH_SQUAD_VIS_CAP(비모바일 28) 불변 · 전투력/연사 스펙은 분대 수(squadN)만 사용', DBG.v182.visCap() === 12 && DBG.v182.mobileVisCap === 12 && DBG.v127.visCap === 28 && /function rushVolleySpec\(R, vis, noPulse\)\{\n  const n = Math\.max\(1, Math\.min\(RUSH_SQUAD_CAP, \(R && R\.squadN\) \|\| 1\)\);/.test(SARC));
  /* 분대 29 — 숫자(×29)·전투력 그대로, 그리는 메쉬만 12 */
  R.squadN = 29; R.bestSquad = 29;
  const fp29 = DBG.v173.firepower();
  const spec = DBG.v127.volleySpec(R, null);
  for (let i = 0; i < 10; i++) { clock.t += 16.7; W.updateArcade(1 / 60, { x: 0, z: 0 }); }
  const hiddenLeft = R.squadPool.filter((q, i) => i >= 12 && q.pet.group.visible).length;
  ok('분대 29 — R.squadN 29 유지 · volleySpec.n ' + spec.n + ' · 화력 지수 ' + fp29 + ' · 가시 분대 메쉬 ' + R._squadDrawn + ' (12 캡) · 13번째 이후 group.visible=false ' + hiddenLeft, R.squadN === 29 && fp29 > 0 && spec.n === 29 && R._squadDrawn === 12 && hiddenLeft === 0, { n: R.squadN, drawn: R._squadDrawn, streams: spec.streams, hiddenLeft });
  ok('모바일 caps() — enemyCap 36 · escortCap 30 · visCap 12 · squadN 29', DBG.v182.caps().enemyCap === 36 && DBG.v182.caps().escortCap === 30 && DBG.v182.caps().visCap === 12 && DBG.v182.caps().squadN === 29, DBG.v182.caps());
  /* 먼 적(z<-28) 정지 자세 — 바운스·회전 갱신 0 · 가까운 적은 바운스 */
  const e = R.enemies.find((q) => q.alive) || R.enemies[0];
  e.z = -35; for (let i = 0; i < 4; i++) { clock.t += 16.7; W.updateArcade(1 / 60, { x: 0, z: 0 }); }
  const yFar = e.ep && e.ep.group.position.y, ryFar = e.ep && e.ep.group.rotation.z;
  e.z = -12; for (let i = 0; i < 4; i++) { clock.t += 16.7; W.updateArcade(1 / 60, { x: 0, z: 0 }); }
  ok('먼 적 z<-28 정지 자세 — group.y ' + yFar + ' · rot.z ' + ryFar + ' (둘 다 0) vs 근거리 적 바운스/틸트 발생', yFar === 0 && ryFar === 0 && (e.ep.group.position.y !== 0 || e.ep.group.rotation.z !== 0), { yFar, ryFar, yNear: e.ep && e.ep.group.position.y, rzNear: e.ep && e.ep.group.rotation.z });
  /* 비모바일 계약 — 같은 분대 29 의 화력·줄기·연사 스펙은 모바일/비모바일 동일(그리는 수만 12 vs 28) */
  env.W.isMobile = false;
  const fp29D = DBG.v173.firepower(); const specD = DBG.v127.volleySpec(R, null);
  ok('비모바일 회귀 0 — visCap 28 · 화력·스펙 동일(fp ' + fp29 + '=' + fp29D + ' · streams ' + spec.streams + '=' + specD.streams + ')', DBG.v182.visCap() === 28 && DBG.v182.mobile() === false && fp29 === fp29D && spec.streams === specD.streams && spec.fireCd === specD.fireCd);
}

/* ================================================================ [3] 모바일 DPR 1.0 + perfTier 0→1→2 */
section('[3] 모바일 DPR 1.0 고정 + perfTier 0→1→2 자동 경량화 (22ms 초과 · 파티클 50%/25% · 장식 시야 · 쾄속 회복)');
{
  const env = boot(90210); const { W } = env; const DBG = W.arcadeDebug;
  W.arcadeStart('rush', 1);
  const R = W.arcade.rush;
  const d0 = DBG.v182.dpr();
  ok('시작 직후 DPR v185 자동 — pr/max 1.5 · min(강등 하한) 1.25 · floor 1.0 (altitude)', d0.pr === 1.5 && d0.max === 1.5 && d0.min === 1.25 && d0.floor === 1.0, d0);
  ok('perfTier 초기 0 · status() — mobile/visCap 12/dpr 1.5', DBG.v182.tier() === 0 && DBG.v182.status().mobile === true && DBG.v182.status().visCap === 12 && DBG.v182.status().dpr === 1.5);
  DBG.v182.reset();
  ok('22ms 이하 쾄속 프레임 — tier 0 유지', (() => { let t = 5000; for (let i = 0; i < 30; i++) { t += 16.7; DBG.v182.tick(t); } return DBG.v182.tier() === 0; })());
  /* 83ms(=12fps) 한 프레임 → 즉시 tier 1 */
  DBG.v182.tick(6000); DBG.v182.tick(6083);
  ok('83ms 한 프레임(22ms 초과 누적 ≥33ms) → 즉시 tier 1', DBG.v182.tier() === 1 && DBG.v182.particleFactor() === 0.5, DBG.v182.status());
  DBG.v182.tick(6166);
  ok('83ms 연속 → tier 2 (상한 2)', DBG.v182.tier() === 2 && DBG.v182.particleFactor() === 0.25, DBG.v182.status());
  /* 장식 IM 시야 축소 — tier 2 cull 시 hidden 증가 */
  const di0 = DBG.v173.decorInfo();
  DBG.v173.cull(R, true);
  const hidT2 = DBG.v173.decorInfo();
  ok('tier 2 장식 IM 시야 축소(near 14→2 · far -82→-60) — 숨김 ' + di0.hidden + ' → ' + hidT2.lastHidden + ' (≥ tier0)', hidT2.lastHidden >= di0.lastHidden && hidT2.lastHidden > 80, { tier0: di0.lastHidden, tier2: hidT2.lastHidden });
  /* 2.5초 쾄속 → tier 한 칸 회복 */
  let t = 7000;
  for (let i = 0; i < 200; i++) { t += 16.7; DBG.v182.tick(t); }
  ok('2.5초 쾄속(16.7ms) → tier 2→1 회복 (다운스 ' + DBG.v182.status().downs + ')', DBG.v182.tier() === 1 && DBG.v182.status().downs === 1, DBG.v182.status());
  DBG.v182.reset();
  ok('reset() → tier 0 · 파티클 계수 1', DBG.v182.tier() === 0 && DBG.v182.particleFactor() === 1);
  ok('파티클 발사 계수 — parity: rushMakeFx3D burst · rushLp3D 모두 rush182ParticleK() 적용', /const k = Math\.max\(1, Math\.round\(\(o\.count \|\| 4\) \* 0\.6 \* rush182ParticleK\(\)\)\)/.test(SARC) && /n = Math\.max\(1, Math\.round\(n \* rush182ParticleK\(\)\)\);/.test(SARC));
  /* updateArcade 실프레임 틱 — 83ms 간격이면 tier 상승 */
  DBG.v182.reset();
  W.updateArcade(1 / 60, { x: 0, z: 0 }); /* last 설정 */
  clock.t += 83; W.updateArcade(1 / 60, { x: 0, z: 0 });
  ok('updateArcade 실측 rAF — 83ms 간격 1회에 tier 1 상승', DBG.v182.tier() === 1, DBG.v182.status());
}

/* ================================================================ [4] 실시간 진단 FPS 배지 */
section('[4] 실시간 진단 FPS 배지 — js/petland-v182-fps-hud.js (1줄 11px · 우하단 · 3탭 토글 · 모바일 DPR 1.0 가드)');
{
  /* 최소 DOM 샌드박스 */
  const styleRec = { cssText: '' };
  const hudEl = { id: '', style: styleRec, textContent: '', attributes: {}, setAttribute(k, v) { this.attributes[k] = v; }, getAttribute(k) { return this.attributes[k] || null; }, getBoundingClientRect() { return { left: 100, right: 300, top: 880, bottom: 894, width: 200, height: 14 }; } };
  const added = [];
  let found = null; const created = [];
  const body = { appendChild(c) { added.push(c); if (c && c.id === 'v182FpsHud') found = c; return c; } };
  const doc = { readyState: 'complete', body, documentElement: body, createElement(t) { const e = { id: '', style: {}, textContent: '', setAttribute() {}, getBoundingClientRect() { return { left: 100, right: 300, top: 880, bottom: 894, width: 200, height: 14 }; } }; created.push(e); return e; }, getElementById(id) { return id === 'v182FpsHud' ? found : null; }, addEventListener() {} }; 
  const realEl = hudEl; /* 모듈이 createElement 로 만든 실제 el 은 created[0] — 신경 쓰이지 않게 style/textContent 는 아래에서 그 요소를 사용 */
  const scene = new THREE.Group();
  const mkSkin = () => { const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()); sm.bind(new THREE.Skeleton([new THREE.Bone()])); return sm; };
  scene.add(mkSkin()); scene.add(mkSkin());
  const hiddenGrp = new THREE.Group(); hiddenGrp.visible = false; hiddenGrp.add(mkSkin()); scene.add(hiddenGrp);
  const ctxOfCalls = [];
  const win = { document: doc, navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-G991N) Mobile Safari/537.36' }, matchMedia: () => ({ matches: true }), performance: { now: () => 1000 }, addEventListener() {}, removeEventListener() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {}, devicePixelRatio: 2.625,
    CPL: { W: { isMobile: true, renderer: { info: { render: { calls: 82, triangles: 46300 } }, getPixelRatio() { return 1.0; } }, arcade: { active: 'rush', rush: { scene } } },
      arcadeDebug: { v182: { tier() { return 1; } } }, V96: { ctxOf(cv, w, h, cap) { ctxOfCalls.push(cap); return {}; } } } };
  win.window = win; win.self = win;
  const ctx = vm.createContext(win);
  vm.runInContext(HUD, ctx, { filename: 'petland-v182-fps-hud.js' });
  const H = win.CPL.FpsHud;
  const el = created[0] || realEl;
  ok('모듈 로드 — CPL.FpsHud · 버전 182 · HUD DOM 생성(#v182FpsHud) · start', !!H && H.version === 182 && H.id === 'v182FpsHud' && H.state().started === true && H.state().hasEl === true && added.length === 1 && added[0] === el && el.id === 'v182FpsHud');
  const css = el.style.cssText;
  ok('스타일 계약 — 우하단 구석(right/bottom safe-area + 2px) · 11px 1줄 · pointer-events none · blur 0 · text-stroke 0 · filter none · z 최상위',
    /position:fixed/.test(css) && /right:max\(2px,env\(safe-area-inset-right,0px\)\)/.test(css) && /bottom:max\(2px,env\(safe-area-inset-bottom,0px\)\)/.test(css) && /font:600 11px\/14px/.test(css) && /pointer-events:none/.test(css) && /filter:none/.test(css) && /-webkit-text-stroke:0/.test(css) && /backdrop-filter:none/.test(css) && !/blur\(/.test(css) && /z-index:2147483600/.test(css), css.slice(0, 200));
  /* 83ms × 4프레임 = 1창(≥250ms) × 8창 → 수렴 */
  const s = H._internals.sample;
  let ts = 10000;
  s(ts);
  for (let w = 0; w < 8; w++) { for (let k = 0; k < 4; k++) { ts += 83; s(ts); H._internals.updateBadge(false); } }
  H.refresh();
  const txt = H.text();
  ok('진단 문구 한 줄 형식 — "' + txt + '" (12fps · 83ms · dc82 · tri46.3k · sm2(보이는 것만) · dpr1.0 · t1)', /^12fps · 83ms · dc82 · tri46\.3k · sm2 · dpr1\.0 · t1$/.test(txt), txt);
  ok('DOM textContent 동기화 — 250ms 창마다 갱신 · textWrites ≤ samples', el.textContent === txt && H.state().stats.textWrites >= 1 && H.state().stats.textWrites <= H.state().stats.samples + 2, H.state().stats);
  ok('sm = 화면에 보이는 SkinnedMesh 만(숨긴 부모 1개 제외) — countSkinned 2', H._internals.countSkinned() === 2);
  /* 3탭 숨김 토글 */
  H.tapAt(50, 50); /* 밖 */
  H.tapAt(200, 886); H.tapAt(200, 886);
  ok('탭 2회 — 아직 표시', H.visible() === true && H.state().stats.toggles === 0);
  H.tapAt(200, 886);
  ok('3탭(700ms 창) — 숨김 토글(display none)', H.visible() === false && el.style.display === 'none' && H.state().stats.toggles === 1);
  H.tapAt(200, 886); H.tapAt(200, 886); H.tapAt(200, 886);
  ok('숨긴 뒤 같은 자리 3탭 — 다시 표시', H.visible() === true && el.style.display === 'block' && H.state().stats.toggles === 2);
  /* 모바일 공통 가드 — 2D ctxOf DPR 1.0 · 아쿠아 DPR 플래그 */
  const g = H.installMobilePerfGuards();
  win.CPL.V96.ctxOf({ width: 0, height: 0 }, 412, 915, 2);
  ok('모바일 공통 가드 v185 — 저프레임(12fps) 자동 강등 1.25(Dpr capDpr 2→1.25) · __v182AquaDpr=false(1.0 고정 폐지)', g.ctxWrapped === true && g.aquaFlag === true && win.CPL.W.__v182AquaDpr === false && ctxOfCalls.length === 1 && ctxOfCalls[0] === 1.25, { g, ctxOfCalls });
  ok('아쿠아 v185 계약 — 1.0 고정 제거 · _aqGfxProfile 등급별 DPR(절약 1.0 · 자동 1.5 · 높음 2.0)', /function _aqGfxProfile\(\)/.test(read('js/petland-v108-aqua3d.js')) && /_cap185 = _p185 === 'high' \? 2\.0 : 1\.5/.test(read('js/petland-v108-aqua3d.js')) && !/W\.__v182AquaDpr\) return 1/.test(read('js/petland-v108-aqua3d.js')) && /_p === 'high'\) return Math\.max\(1\.5, Math\.min\(2\.0, dv\)\)/.test(read('js/petland-v106-games.js')));
}

/* ================================================================ [5] <10fps 실기기 범인 제거 */
section('[5] <10fps 실기기 범인 제거 — CSS drop-shadow/infinite · getError · render 1회 · shadowMap · 게이트 텍스처');
{
  const block = CSSPLAY.slice(CSSPLAY.indexOf('/* ================================================================ v182 실기기 <10fps'));
  const blockCode = block.replace(/\/\*[\s\S]*?\*\//g, '');
  const dropRules = (blockCode.match(/\{ filter: none !important; \}/g) || []).length;
  const pauseRules = (blockCode.match(/\{ animation-play-state: paused !important; \}/g) || []).length;
  const hiddenLine = blockCode.split('\n').filter((l) => /#hudTL/.test(l) && /#v173WdAvatarBtn/.test(l) && /animation-play-state: paused/.test(l))[0] || '';
  const hiddenCnt = (hiddenLine.match(/mg-exclusive\.mg-exclusive #[A-Za-z0-9]+/g) || []).length;
  ok('CSS mg-exclusive override — drop-shadow → none ' + dropRules + '룰(≥160) · infinite → paused ' + pauseRules + '룰(≥110) · 숨김 레이어 ' + hiddenCnt + ' ID(≥38)', dropRules >= 160 && pauseRules >= 110 && hiddenCnt >= 38, { dropRules, pauseRules, hiddenCnt });
  ok('override 는 원문 무수정 추가분만 — 특이도 html body.mg-exclusive.mg-exclusive + !important · blur 0 · text-stroke 0 · :has 0',
    !/:has\(/.test(blockCode) && !/\bblur\(/.test(blockCode) && !/text-stroke/.test(blockCode) && /html body\.mg-exclusive\.mg-exclusive #arcadePlay\.v59 #v59Hud \.v59-slot img \{ filter: none !important; \}/.test(blockCode));
  ok('원본 CSS 는 무수정(정적 drop-shadow 178+ · infinite 128규칙 그대로) · JS 주입 match3 타일·팝업·러시 콤보도 override', /html body\.mg-exclusive\.mg-exclusive #arcadePlay\[data-game="match3"\] #m3Board \.m3-cell \.m3-tile[,{]/.test(blockCode) && /#cplPopLayer \.cplp-main/.test(blockCode) && /#arcadePlay #rushComboBadge\.v96-rushcombo\[data-tier="4"\]/.test(blockCode));
  /* gl.getError 0 · arcade 프레임당 render 1회 */
  const jsFiles = fs.readdirSync(P('js')).filter((n) => n.endsWith('.js')).map((n) => 'js/' + n);
  const getErr = jsFiles.reduce((a, f) => a + ((read(f).match(/\.getError\s*\(/g) || []).length), 0);
  ok('gl.getError() 동기 스톨 — 전 JS 0건', getErr === 0, getErr);
  const updArc = SARC.slice(SARC.indexOf('W.updateArcade = function(dt, input){'), SARC.indexOf('W.arcadeHud = function(){'));
  ok('아케이드 프레임당 renderer.render — 러시·서바이벌 각 1회(rush 1 + survival 1, else-if) · 중복 렌더 0', (updArc.match(/W\.renderer\.render\(/g) || []).length === 2 && /if \(AR\.active === 'rush' && AR\.rush\.scene\) \{[\s\S]*?W\.renderer\.render\(AR\.rush\.scene, AR\.rush\.cam\); \}\n  else if \(AR\.active === 'survival'/.test(updArc));
  /* 모바일 shadowMap OFF + 모바일 DPR 1.0 가드 */
  ok('updateArcade v185 — _v185ShOn(low/ultra OFF · 모바일 높음만 ON) · rush185DprTick 등급별 DPR(1.0 고정 폐지)', /const _v185ShOn = \(W\.quality !== 'low' && W\.quality !== 'ultra'\) && \(!W\.isMobile \|\| rush185GfxProfile\(\) === 'high'\);/.test(updArc) && /if \(_v185ShOn && rr\.shadowMap\)/.test(updArc) && /else if \(rr\.shadowMap && rr\.shadowMap\.enabled\) \{ rr\.shadowMap\.enabled = false;/.test(updArc) && /rush185DprTick\(\);/.test(updArc) && !/RUSH_V182_MOBILE_DPR/.test(updArc));
  /* 성장형 게이트 캔버스/텍스처 스로틀 */
  ok('성장형(grow) 게이트 숫자판 CanvasTexture — 모바일 perfTier≥1 에서 재그리기 250ms 로 추가 스로틀(뒤집힘 즉시 · v181 0.07s 계약 유지)', /_lastGrowT182/.test(SARC) && /kind === 'grow' && !opt\.flipped && rush182Mobile\(\) && rush182Tier\(\) >= 1/.test(SARC) && /_n - this\._lastGrowT182\) < 250\) return;/.test(SARC));
  ok('모바일 적 상한 — 스폰·근접 미니웨이브·게이트 뒤 떼·보스 호위 전부 R.enemyCap/R.escortCap 경유(v185 등급별 rush185EnemyCap/EscortCap)', /R\.enemyCap = rush185EnemyCap\(\);/.test(SARC) && /R\.escortCap = rush185EscortCap\(\);/.test(SARC) && /\(R\.escortCap \|\| RUSH_V173_ESCORT_CAP\)/.test(SARC));
}

/* ================================================================ [6] rAF/dt 안전망 */
section('[6] rAF/dt 안전망 — 전 미니게임 루프 0.05s 클램프 · 신규 타이머 0');
{
  const MAIN = read('js/bundle-minigames-v92-151.js');
  const V96B = read('js/bundle-v96-mega.js');
  ok('메인 frame — rawDt 0.05 클램프 · hidden 스킵 · 아케이드 분기에서 updateArcade 1회 후 return', /if \(!\(rawDt > 0\)\) rawDt = 0\.016; const dt = Math\.min\(rawDt, 0\.05\);/.test(MAIN) && /if \(document\.hidden\) return;/.test(MAIN));
  ok('러시·서바이벌 updateRush/updateSurvival — dt 0.05 클램프 2곳 · V96 2D 루프 startLoop 0.05 클램프 · 2D ctxOf DPR', /if \(!\(dt > 0\)\) dt = 0; else if \(dt > 0\.05\) dt = 0\.05;\n  const rdt = dt;/.test(SARC) && /if \(!\(dt > 0\)\) dt = 0; else if \(dt > 0\.05\) dt = 0\.05;\n  const rdt = dt;/.test(SARC) && /if \(dt > 0\.05\) dt = 0\.05;\n    if \(W\.arcade\.paused\)/.test(V96B));
  const tarc = read('js/petland-arcade.js');
  ok('신규 setInterval 0 · 신규 setTimeout 보강 루프 0 (기존 SFX·보너스 벽 정리만) · setTimeout 신규 호출 0', (HUD_CODE.match(/setInterval\(/g) || []).length === 0 && (HUD_CODE.match(/setTimeout\(/g) || []).length === 0);
  ok('arcadeCatchupStep 안전 가드 유지 — 13fps 이하 보정 0(스파이럴 오브 데스 차단)', /if \(_ema > 0\.075\) return 0;/.test(tarc));
}

/* ================================================================ [7] 회귀 0 */
section('[7] 회귀 0 — v181-rush-60fps · v180-rush-lwz · v179-all-perf · v175-text-audit');
{
  const run = (file) => { try { return { out: execFileSync(process.execPath, [P('tests/' + file)], { encoding: 'utf8', timeout: 240000, maxBuffer: 64 * 1024 * 1024 }), code: 0 }; } catch (e) { return { out: String((e && e.stdout) || '') + String((e && e.stderr) || ''), code: e && e.status || 1 }; } };
  const r181 = run('v181-rush-60fps.test.js');
  ok('v181-rush-60fps — PASS 49 · FAIL 0 (v182 수치 하한 1건만 최소 갱신: B SkinnedMesh 35→24)', r181.code === 0 && /v181-rush-60fps — PASS 49 · FAIL 0/.test(r181.out), r181.out.slice(-200));
  const r180 = run('v180-rush-lwz.test.js');
  ok('v180-rush-lwz — PASS 92 · FAIL 0', r180.code === 0 && /v180-rush-lwz — PASS 92 · FAIL 0/.test(r180.out), r180.out.slice(-200));
  const r179 = run('v179-all-perf.test.js');
  ok('v179-all-perf — PASS 68 · FAIL 0 (DPR 하한 1.0 계약 유지)', r179.code === 0 && /v179-all-perf — PASS 68 · FAIL 0/.test(r179.out), r179.out.slice(-200));
  const r175 = run('v175-text-audit.test.js');
  ok('v175-text-audit — PASS 39 · FAIL 0 (루트 CSS 37장 · text-stroke/blur 0 · arcade-play.css 추가분 통과)', r175.code === 0 && /PASS 39  FAIL 0/.test(r175.out), r175.out.slice(-200));
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v182-real-60fps — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
