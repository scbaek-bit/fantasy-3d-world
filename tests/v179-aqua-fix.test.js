/* v179 병렬 3 — 『오션 먹방!』 (72255·72258 "아쿠아 그래픽 깨지고 엄청 끊겨" · 72283 "부스트는 누르면 빨라지는거지")
   실행: node tests/v179-aqua-fix.test.js  (순수 Node · 실제 THREE r149 + 가짜 DOM/WebGLRenderer — Playwright/Chromium/스크린샷 0)

   [0] 문법 — 수정 JS 2파일 node --check PASS · blur( 0건 · 번들 11개 무접촉
   [1] 실측 전→후 드로우콜 — v106+v108 을 실제 THREE 로 실행(buildScene→90프레임)해 draw call 을 센다
       BEFORE(?v=185, 같은 하네스 실측): 평균 901.5콜 · 최대 1,390콜(그림자 패스 프레임) · castShadow 561
       AFTER (v179)                    : 평균 ≤ 60콜 · 최대 ≤ 65콜 · 그림자 패스 0회 · castShadow 14(그림자 OFF)
   [2] 모바일 그림자 패스 0회 — _aquaLowTier() 모바일 true · v175 페이싱 블록 그대로(모바일 low → enabled=false · needsUpdate 0)
   [3] DPR 선명화 — 모바일 clamp(devicePixelRatio, 1.25, 1.75) · 3D/2D 오버레이 DPR 1:1 · 3D 캔버스 CSS = 뷰포트 px(주소창 늘어짐 0)
   [4] Z-fighting — camera near/far 비율 900~5600× → 4~35× (near 0.1→0.3H · far 3.2H→H+250)
   [5] 물고기 병합 — 스키닝 프리미티브 4개 → 1 SkinnedMesh(드로우콜 1/마리) · 스키닝·아틀라스 uv·버텍스 컬러 보존
   [6] GC — frame() 본문 new THREE.* 는 기존 60 + 지연 캐시 2줄(프레임당 실행 0) · v179 배치 헬퍼 스크래치 재사용
   [7] 부스트 홀드 가속(72283) — pointerdown ON → 누르는 동안 지속 → pointerup/cancel/leave 즉시 OFF → 게이지 소진 자동 해제 · 원샷 버스트 폐지
   [8] v175/v177 계약 보존 — aqStepV177 · 8프레임 그림자 페이싱 블록 · 적응형 dprMul 상수 */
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
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }
const S106 = read('js/petland-v106-games.js');
const S108 = read('js/petland-v108-aqua3d.js');
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ================================================================ [0] 문법 · blur 0 · 번들 무접촉 */
section('[0] 문법 · blur( 0건 · 번들 11개 무접촉');
for (const f of ['js/petland-v106-games.js', 'js/petland-v108-aqua3d.js']) {
  let okc = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
  ok('node --check ' + f, okc, msg);
}
ok('blur( 0건 유지 — v106 · v108', !/blur\(/.test(S106) && !/blur\(/.test(S108));
{
  const bundles = fs.readdirSync(P('js')).filter((n) => /^bundle-.*\.js$/.test(n));
  const leaked = bundles.filter((n) => /v179|reefBatchAdd|updateReefBatches|foodBatchOf|aqBoostHoldStart/.test(read('js/' + n)));
  ok('번들 11개 무접촉 — v179 표식 0건', bundles.length === 11 && leaked.length === 0, leaked);
}

/* ================================================================ 하네스 — 실제 THREE r149 + 가짜 DOM/WebGLRenderer */
function ctx2d() {
  const grad = { addColorStop() {} };
  return {
    canvas: null, fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', lineJoin: '', font: '', textAlign: '', textBaseline: '', globalAlpha: 1, globalCompositeOperation: '',
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, arcTo() {}, ellipse() {}, rect() {}, fill() {}, stroke() {}, clearRect() {}, fillRect() {}, strokeRect() {},
    translate() {}, rotate() {}, scale() {}, setTransform() {}, resetTransform() {}, clip() {}, quadraticCurveTo() {}, bezierCurveTo() {}, drawImage() {}, setLineDash() {},
    createLinearGradient() { return grad; }, createRadialGradient() { return grad; }, createPattern() { return null; },
    measureText(t) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font || ''); const f2 = m ? +m[1] : 12; return { width: String(t == null ? '' : t).length * f2 * 0.6 }; },
    fillText() {}, strokeText() {}, getImageData() { return { data: new Uint8ClampedArray(4) }; }, putImageData() {}, createImageData() { return { data: new Uint8ClampedArray(4) }; }
  };
}
function fakeEl(tag, doc, id0) {
  const el = {
    tagName: tag || 'div', id: id0 || '', className: '', textContent: '', hidden: false, isConnected: true, width: 300, height: 150,
    style: { _p: {}, setProperty(k, v) { this._p[k] = String(v); }, removeProperty(k) { delete this._p[k]; }, cssText: '', display: '', getPropertyValue(k) { return this._p[k] || ''; } },
    dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, addEventListener() {}, removeEventListener() {},
    appendChild(c) { this.children.push(c); if (c && c.id) doc._els[c.id] = c; return c; },
    insertBefore(c) { this.children.unshift(c); if (c && c.id) doc._els[c.id] = c; return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return c; },
    remove() { if (this.id && doc._els[this.id] === this) delete doc._els[this.id]; },
    querySelector() { return null; }, querySelectorAll() { return { length: 0, forEach() {} }; }, closest() { return null; }, focus() {}, click() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844, bottom: 844, right: 390 }; },
    getContext(kind) { if (kind === '2d') { if (!this._c2) { this._c2 = ctx2d(); this._c2.canvas = this; } return this._c2; } return null; },
    setPointerCapture() {}, releasePointerCapture() {}, getRootNode() { return doc; }, contains() { return false; }
  };
  let html = '';
  Object.defineProperty(el, 'innerHTML', { get() { return html; }, set(v) { html = String(v); } });
  return el;
}
function makeHarness(opts) {
  opts = opts || {};
  const els = {};
  const doc = {
    _els: els, body: null, documentElement: null, visibilityState: 'visible', hidden: false,
    createElement(t) { return fakeEl(t, doc); }, createElementNS(ns, t) { return fakeEl(t, doc); },
    getElementById(id) { return els[id] || null; }, querySelector() { return null; }, querySelectorAll() { return { length: 0, forEach() {} }; },
    addEventListener() {}, removeEventListener() {}
  };
  doc.body = fakeEl('body', doc); doc.documentElement = fakeEl('html', doc);
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, Map, Set, WeakMap, Float32Array, Float64Array, Uint16Array, Uint32Array, Uint8Array, Uint8ClampedArray, Int32Array, Int16Array, Int8Array, ArrayBuffer, DataView, isFinite, isNaN, parseFloat, parseInt, Promise, Error, TypeError, RangeError,
    performance: { now: () => sandbox._now }, _now: 0,
    requestAnimationFrame(fn) { sandbox._raf = fn; return 1; }, cancelAnimationFrame() {}, setTimeout() { return 1; }, clearTimeout() {},
    Image: function () { return { complete: false, naturalWidth: 0, set src(v) {} }; },
    document: doc, devicePixelRatio: opts.dpr || 3.5, innerWidth: 390, innerHeight: 844,
    addEventListener() {}, removeEventListener() {}, navigator: { userAgent: opts.mobile === false ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' : 'Mozilla/5.0 (Linux; Android 13; SM-S908N) Mobile' },
    matchMedia() { return { matches: opts.mobile !== false, addEventListener() {}, removeEventListener() {} }; }
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const D = { W: {}, UI: { icon: function () { return '<svg></svg>'; }, toast() {} }, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
  const root = fakeEl('div', doc, 'aquaHud');
  const canvas = fakeEl('canvas', doc); canvas.className = 'v96-cv';
  D.V96 = { visibleHud() {}, mkHud() { return root; }, mountCanvas() { return canvas; }, startLoop() {}, sfx() {}, haptic() {}, end() { return {}; }, rr() {}, api: {}, clearTag() {} };
  sandbox.CPL = D; D.W = { dprCap: 2, isMobile: opts.mobile !== false };
  const ctx = vm.createContext(sandbox);
  vm.runInContext('(function(){ let s = 12345; Math.random = function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();', ctx);
  vm.runInContext(fs.readFileSync(P('lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  const THREE = sandbox.THREE;
  const stats = { renders: 0, maxTotal: 0, sumTotal: 0, last: null, shadowPasses: 0, frames: [] };
  THREE.WebGLRenderer = function (opts2) {
    const self = { opts: opts2, shadowMap: { enabled: false, autoUpdate: true, needsUpdate: false, type: 0 }, info: { render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 } }, outputEncoding: 0, toneMapping: 0, toneMappingExposure: 1, _pr: 1, _size: [0, 0] };
    self.setPixelRatio = function (v) { self._pr = v; }; self.getPixelRatio = function () { return self._pr; };
    self.setSize = function (w, h) { self._size = [w, h]; }; self.getContext = function () { return { isContextLost: () => false }; };
    self.dispose = function () {}; self.forceContextLoss = function () {}; self.compile = function () {};
    self.render = function (scene, cam) {
      let calls = 0, tris = 0, im = 0, plain = 0, cast = 0;
      scene.traverseVisible(function (o) {
        if (!o.isMesh && !o.isSkinnedMesh) return;
        if (o.isInstancedMesh) { if (o.count > 0) { calls++; im++; } } else { calls++; plain++; }
        if (o.castShadow) cast++;
        const g = o.geometry;
        if (g) { const nn = g.index ? g.index.count : (g.attributes && g.attributes.position ? g.attributes.position.count : 0); tris += Math.floor(nn / 3) * (o.isInstancedMesh ? o.count : 1); }
      });
      const sm = self.shadowMap; let shadowPass = 0;
      if (sm.enabled && (sm.autoUpdate || sm.needsUpdate)) { shadowPass = 1; sm.needsUpdate = false; stats.shadowPasses++; }
      const total = calls + (shadowPass ? cast : 0);
      stats.renders++; stats.maxTotal = Math.max(stats.maxTotal, total); stats.sumTotal += total;
      stats.last = { calls: total, plain: plain, instanced: im, castShadow: cast, shadowPass: shadowPass, tris: Math.round(tris), dpr: self._pr, size: self._size.slice(), shadowEnabled: sm.enabled, autoUpdate: sm.autoUpdate, shadowType: sm.type };
      self.info.render.calls = total; self.info.render.triangles = tris;
      return total;
    };
    return self;
  };
  sandbox.THREE.GLTFLoader = function () { this.load = function (url, ok2, prog, err) { if (err) err(new Error('stub')); }; };
  vm.runInContext(S106, ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(S108, ctx, { filename: 'petland-v108-aqua3d.js' });
  return { sandbox, D, doc, root, canvas, THREE, stats };
}

/* ================================================================ [1] 실측 전→후 드로우콜 */
section('[1] 실측 전→후 드로우콜 — 실제 THREE 로 buildScene→90프레임 실행');
const HARNESS_BEFORE = { avgCalls: 901.5, maxCalls: 1390, lastCalls: 829, plain: 819, instanced: 10, castShadow: 561, dpr: 1.5 }; /* ?v=185 HEAD 를 같은 하네스로 실측 */
let H = null, hook = null, A3 = null;
{
  H = makeHarness({ mobile: true, dpr: 3.5 });
  const v106 = H.D.V106.aquaDebug, v108 = H.D.V108.aquaDebug;
  hook = v108.v179; A3 = hook.A3;
  ok('v179 디버그 훅 노출', !!hook && !!A3 && !!v106.v179);
  /* 템플릿 주입 — 병합 완료 상태(프리미티브 1메시) · reefSrc 30종 */
  const REEF_FILES = ['reef_arch', 'reef_rock', 'coral_brain', 'coral_branch', 'coral_fan', 'coral_soft', 'coral_table', 'coral_tube', 'kelp', 'seagrass', 'anemone', 'giant_clam', 'wreck_chest', 'amphora', 'column_fallen', 'column_sunken', 'sponge_barrel', 'urchins', 'fish_angel', 'fish_puffer', 'fish_striped', 'fish_school', 'manta_ray', 'sea_turtle', 'reef_shark', 'jellyfish', 'octopus', 'seahorse', 'light_rays', 'bubble_stream'];
  const CUTE = ['clownfish', 'tetra', 'blue_tang', 'yellow_tang', 'puffer', 'butterfly_fish', 'cowfish', 'anglerfish', 'koi', 'shark', 'humphead', 'swordfish', 'goblin_shark', 'cardinal_fish', 'zebra_clown_fish', 'tang', 'goldfish', 'blue_goldfish', 'moorish_idol', 'royal_gramma', 'mandarin_fish', 'flatfish', 'turbot', 'blobfish', 'flower_horn', 'red_snapper', 'piranha', 'betta', 'lionfish', 'black_lion_fish', 'coral_grouper', 'tuna', 'sunfish', 'armored_catfish', 'parrot_fish'];
  const LEGEND = ['lg_whale_shark', 'lg_orca', 'lg_hammerhead', 'lg_dolphin', 'lg_manta_ray', 'lg_octopus'];
  const CREATURES = ['fish_angel', 'fish_puffer', 'fish_striped', 'fish_school', 'manta_ray', 'sea_turtle', 'reef_shark', 'jellyfish', 'octopus', 'seahorse'];
  for (const k of REEF_FILES) {
    const geo = new H.THREE.BufferGeometry();
    geo.setAttribute('position', new H.THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    geo.setAttribute('normal', new H.THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    geo.setAttribute('color', new H.THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
    geo.setIndex([0, 1, 2]);
    const mat = k === 'light_rays' ? new H.THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: H.THREE.AdditiveBlending, side: H.THREE.DoubleSide }) : new H.THREE.MeshStandardMaterial({ vertexColors: true });
    A3.reefSrc[k] = { geo: geo, mat: mat, draws: 1, tris: 1, key: k, raw: [1, 1, 1] };
  }
  const mkFish = (key) => { const g = new H.THREE.Group(); g.add(new H.THREE.Mesh(new H.THREE.BoxGeometry(1, 0.6, 1), new H.THREE.MeshStandardMaterial({ color: 0xff8844 }))); return { scene: g, animations: [], dims: [1, 0.6, 1], visK: 1, key: key }; };
  for (const k of CUTE) A3.fishSrc[k] = mkFish(k);
  for (const k of CREATURES) A3.fishSrc[k] = mkFish(k);
  for (const k of LEGEND) A3.fishSrc[k] = mkFish(k);
  A3.coreDone = true; A3.fishReady = 50; A3.reefReady = 30;

  let startErr = null;
  try { H.D.W.startV96_aqua(1, { _fishPicked: true }); } catch (e) { startErr = String(e && e.stack || e); }
  ok('startV96_aqua → buildScene 예외 0', !startErr, startErr && startErr.slice(0, 200));
  const st = H.D.V108.aqua3D.status();
  ok('buildScene ok · diorama(바위섬 101·잠수함 7·침몰선 8·불가사리 44·미역 84) 유지 · dioramaErr 0', st.ok === true && st.failed === false && st.diorama && st.diorama.islands === 101 && st.diorama.subs === 7 && st.diorama.ships === 8 && st.diorama.kelps === 84 && !st.dioramaErr, st.diorama);

  let stepErr = null;
  try { for (let i = 0; i < 90; i++) { H.sandbox._now += 1000 / 60; H.D.V106.aquaDebug.step(1, 1 / 60); } } catch (e) { stepErr = String(e && e.stack || e); }
  ok('90프레임 실행 예외 0 · 3D 렌더 오류 0', !stepErr && !H.D.V106.aquaDebug.state()._a3dErr, stepErr && stepErr.slice(0, 200));
  ok('실제 렌더 90회 · 3D 스텝 작동', H.stats.renders === 90 && st.ok === true, H.stats.renders);

  const avg = H.stats.sumTotal / H.stats.renders;
  const last = H.stats.last, st2 = H.D.V108.aqua3D.status(), inst = st2.inst;
  ok('드로우콜 BEFORE 평균 ' + HARNESS_BEFORE.avgCalls + ' → AFTER 평균 ' + avg.toFixed(1) + ' (−' + ((1 - avg / HARNESS_BEFORE.avgCalls) * 100).toFixed(1) + '%) · 최대 ' + HARNESS_BEFORE.maxCalls + ' → ' + H.stats.maxTotal + ' (−' + ((1 - H.stats.maxTotal / HARNESS_BEFORE.maxCalls) * 100).toFixed(1) + '%)',
    avg <= 60 && H.stats.maxTotal <= 65 && avg < HARNESS_BEFORE.avgCalls * 0.12, { avg: +avg.toFixed(1), max: H.stats.maxTotal, last: last.calls });
  ok('정적 산호·해초: 배치 ' + inst.reefBatches + '종(전 743 개별 Mesh) → 이 프레임 ' + inst.reef.draws + '콜(' + inst.reef.inst + ' 인스턴스) · placements ≥ 600', inst.reefBatches === 20 && inst.reef.draws <= 20 && inst.reef.inst >= 20 && A3.occluders.length >= 600, { batches: inst.reefBatches, draws: inst.reef.draws, inst: inst.reef.inst, placements: A3.occluders.length });
  ok('원경 크리처: 엔티티 ' + inst.critterBatched + '마리 → 병합 인스턴스 배치 · 살아있는 스킨드 크리처 ' + inst.critterLive + '(해마)만 유지', inst.critterBatched >= 26 && inst.critBatches >= 8 && inst.critterLive === 3, { batched: inst.critterBatched, live: inst.critterLive });
  ok('학교 물고기 18마리 → InstancedMesh 2콜(종별 1) · 펠릿 IM(구슬+후광) · 빛줄기/코스틱/반짝임/파동 IM', inst.schoolBatches === 2 && inst.pelletIM === true && inst.beamIM && inst.causticIM && inst.sparkleIM && inst.waveIM);
  ok('먹이 물고기: 일반 먹이는 종별 InstancedMesh(' + inst.foodBatches + '종 중 이 프레임 ' + inst.foodBatchDraws + '콜) · 스킨드 엔티티 먹이 ' + A3.foodEnts.size + '(황금·오라만)', inst.foodBatches >= 1 && inst.foodBatchDraws >= 1 && inst.foodBatchDraws <= 30 && A3.foodEnts.size <= 4, { batches: inst.foodBatches, draws: inst.foodBatchDraws, ents: A3.foodEnts.size });
  ok('렌더 통계 — 인스턴스 ' + last.instanced + '콜 + 일반 ' + last.plain + '콜 · 그림자 패스 ' + H.stats.shadowPasses + '회 · 노출 캐스터 ' + last.castShadow, H.stats.shadowPasses === 0 && last.shadowPass === 0 && last.shadowEnabled === false && last.castShadow <= 20, last);
  ok('삼각형 수 유지(시각 자산 손실 0) — ' + last.tris + ' tris (BEFORE 55,539 근사)', last.tris > 45000);
}

/* ================================================================ [2] 모바일 그림자 0회 */
section('[2] 모바일 그림자 패스 0회 — _aquaLowTier 모바일 true · v175 페이싱 블록 유지');
{
  ok('_aquaLowTier() — 모바일에서 true (모바일 아쿠아는 그림자 OFF)', hook._aquaLowTier() === true);
  const hD = makeHarness({ mobile: false, dpr: 2 });
  ok('데스크톱 _aquaLowTier() — 기본 false (데스크톱 그림자 유지)', hD.D.V108.aquaDebug.v179._aquaLowTier() === false);
  ok('buildScene — v175 계약 유지(autoUpdate=!_isMob · 저사양 enabled=false · 첫 needsUpdate) · v179 모바일 항상 저사양 경유', /_sms0\.autoUpdate = !_isMob;/.test(S108) && /if \(_isMob && _aquaLowTier\(\)\) _sms0\.enabled = false;/.test(S108) && /if \(_isMob\) _sms0\.needsUpdate = true;/.test(S108));
  ok('_aquaLowTier — v185 모바일 등급 기준(높음 제외) + 기존 low/ultra·lowFps·LOWSPEC.tier 판정 보존', /function _aquaLowTier\(\)\{[\s\S]{0,600}if \(_aquaIsMobile\(\) && _aqGfxProfile\(\) !== 'high'\) return true;[\s\S]{0,300}W\.quality === 'low' \|\| W\.quality === 'ultra' \|\| W\.lowFps === true[\s\S]{0,300}st\.tier === 'low' \|\| st\.tier === 'ultra'/.test(S108));
  /* v175 페이싱 블록 그대로 — 모바일 _lt=true 면 enabled=false · needsUpdate 0 (그림자 패스 0회) */
  const a0 = S108.indexOf('/* v175 병렬5: 아쿠아3D 그림자 — 모바일 autoUpdate=false 고정');
  const a1 = S108.indexOf('/* --- 렌더 --- */', a0);
  const paceFn = new Function('renderer', 'A3', '_aquaLowTier', S108.slice(a0, a1));
  const sm = { enabled: false, autoUpdate: false, needsUpdate: false };
  const Ab = { _shMob: true, _shQ: undefined, _shF: 0, frames: 0 };
  let upd = 0;
  for (let f = 1; f <= 60; f++) { Ab.frames = f; paceFn({ shadowMap: sm }, Ab, () => true); if (sm.needsUpdate) { upd++; sm.needsUpdate = false; } }
  ok('모바일(_aquaLowTier true) 60프레임 — shadowMap.enabled false · needsUpdate 0회(그림자 패스 0)', sm.enabled === false && upd === 0 && Ab._shQ === true, { enabled: sm.enabled, upd: upd });
  ok('렌더 루프 — 그림자 패스 0회 실측(하네스 90프레임)', H.stats.shadowPasses === 0);
}

/* ================================================================ [3] DPR 선명화 · 2D↔3D 1:1 · 캔버스 CSS */
section('[3] DPR 선명화 — 모바일 clamp(devicePixelRatio,1.25,1.75) · 2D 오버레이 1:1 · 3D 캔버스 CSS=뷰포트');
{
  const F = hook._aquaDprV179;
  ok('v185 자동 등급 DPR — min(dpr, 1.5) · 하한 1.25: 3.5→1.5 · 2.25→1.5 · 1.5→1.5 · 1.0→1.25', F(true, 1.5, 1) === 1.5 && near(F(true, 1.5, 1), 1.5) && (function () { H.sandbox.devicePixelRatio = 2.25; const a = F(true, 1.5, 1); H.sandbox.devicePixelRatio = 1.5; const b = F(true, 1.5, 1); H.sandbox.devicePixelRatio = 1.0; const c = F(true, 1.5, 1); H.sandbox.devicePixelRatio = 3.5; return a === 1.5 && b === 1.5 && c === 1.25; })(), { d: F(true, 1.5, 1) });
  ok('적응형 dprMul — 느려져도 하한 1.25 (0.9 DPR 계단현상 0) · 상한 1.5', F(true, 1.5, 0.5) === 1.25 && F(true, 1.5, 0.78) === 1.25 && F(true, 1.5, 1) === 1.5, [F(true, 1.5, 0.5), F(true, 1.5, 0.78)]);
  ok('실측 3D DPR — devicePixelRatio 3.5 기기에서 v185 자동 1.5 (v183 1.0 고정 폐지)', A3._dpr === 1.5 && H.stats.last.dpr === 1.5, A3._dpr);
  ok('2D 오버레이 DPR = 3D DPR 1:1 — aqOverlayDprV179() === A3._dpr (1.5)', H.D.V106.aquaDebug.v179.apex().overlayDprV179() === A3._dpr && A3._dpr === 1.5, H.D.V106.aquaDebug.v179.apex().overlayDprV179());
  ok('aqDraw 가 aqCtxV179(1:1) 사용 · 레거시 aqCtx/aqOverlayDpr(1.25 고정) 계약 보존(v175)', S106.indexOf('function aqDraw(G){\n  const cv = G.cv; if (!cv) return;\n  const x = aqCtxV179(cv); if (!x) return;') >= 0 && S106.indexOf('function aqOverlayDprV179()') >= 0 && S106.indexOf("if (_p === 'high') return Math.max(1.5, Math.min(2.0, dv));") >= 0 && S106.indexOf('function aqCtx(cv){') >= 0);
  ok('3D 캔버스 CSS = 뷰포트 px(390×844) — 100vh 주소창 늘어짐(세로 11% 왜곡·라벨 어긋남) 제거', A3.canvas && A3.canvas.style._p.width === '390px' && A3.canvas.style._p.height === '844px', A3.canvas && A3.canvas.style._p);
  ok('buildScene·frame 리사이즈 모두 _aqSyncCanvasCss 호출 · _aqVpH(visualViewport 우선)', /_aqSyncCanvasCss\(cv, Wp, Hp\)/.test(S108) && /_aqSyncCanvasCss\(A3\.canvas, Wp, Hp\)/.test(S108) && /function _aqVpH\(\)\{ try \{ const vv = window\.visualViewport; if \(vv && vv\.height > 1\) return vv\.height; \} catch \(e\) \{\} return Math\.max\(1, window\.innerHeight \|\| 844\); \}/.test(S108));
  ok('_aqDprQualityCap v185 — 절약 1.0 · 자동/보통 1.5 · 높음 2.0 상한', S108.indexOf('if (_p185 === \'low\') return Math.min(b, 1.0);') >= 0 && S108.indexOf('return Math.min(b, 1.5);') >= 0 && S108.indexOf('Math.min(dev, 2.0)), 2.0)') >= 0);
}

/* ================================================================ [4] Z-fighting — near/far */
section('[4] Z-fighting — camera near/far 비율 900~5600× → 4~35×');
{
  const m = /cam\.fov = 38; cam\.near = Math\.max\(0\.2, H \* 0\.3\); cam\.far = Math\.max\(60, H \+ 250\); cam\.updateProjectionMatrix\(\);/.exec(S108);
  ok('frame — near = max(0.2, 0.3H) · far = max(60, H+250)', !!m);
  const f = (Hh) => ({ near: Math.max(0.2, Hh * 0.3), far: Math.max(60, Hh + 250) });
  const z = f(25.9), farOut = f(177);   /* 시작 시야 H≈25.9 · 최대 줌아웃 H≈177 */
  const rZ = z.far / z.near, rO = farOut.far / farOut.near;
  const rOldZ = 90 / 0.1, rOldO = (177 * 3.2) / 0.1;
  ok('줌인 근처 비율 ' + rOldZ.toFixed(0) + '× → ' + rZ.toFixed(1) + '× · 최대 줌아웃 ' + rOldO.toFixed(0) + '× → ' + rO.toFixed(1) + '× (≤40×)', rZ <= 40 && rO <= 40 && rZ < rOldZ / 20 && rO < rOldO / 100, { rZ: +rZ.toFixed(1), rO: +rO.toFixed(1) });
  ok('가시 최근접(z=+3 수면) 클리핑 0 — near < H-3 (시작 ' + z.near.toFixed(1) + ' < ' + (25.9 - 3).toFixed(1) + ' · 줌아웃 ' + farOut.near.toFixed(1) + ' < ' + (177 - 3) + ') · far ≥ H+240(스커트 벽)', z.near < 25.9 - 3 && farOut.near < 177 - 3 && z.far >= 25.9 + 240 && farOut.far >= 177 + 240);
  ok('깊이 정밀도(24bit) 시작 시야 — ' + (Math.pow(25.9, 2) / (0.1 * 16777216)).toFixed(4) + ' → ' + (Math.pow(25.9, 2) / (z.near * 16777216)).toExponential(2) + ' world (z=-0.34 산호 간격 대비)', Math.pow(25.9, 2) / (z.near * 16777216) < 1e-4);
}

/* ================================================================ [5] 물고기 병합 — 프리미티브 4 → 1 SkinnedMesh */
section('[5] 물고기 병합 — 4 프리미티브 → 1 SkinnedMesh(드로우콜 1/마리) · 스키닝·아틀라스 보존');
{
  const T = H.THREE;
  const root = new T.Group();
  const arm = new T.Group(); arm.name = 'Armature'; root.add(arm);
  const bone = new T.Bone(); bone.name = 'Root'; arm.add(bone);
  const skeleton = new T.Skeleton([bone]);
  const node = new T.Group(); node.name = 'Clownfish'; root.add(node);
  const mk = (matName, color, boxMinX) => {
    const g = new T.BufferGeometry();
    const pos = [-0.5, -0.4, boxMinX, 0.5, 0.4, 0.2, 0.2, 0.1, 0.3];
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
    g.setIndex([0, 1, 2]);
    const mesh = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ name: matName, color: color }));
    mesh.bind(skeleton, new T.Matrix4());
    node.add(mesh);
    return mesh;
  };
  mk('Clownfish_Main', 0xff7722, -0.5); mk('Clownfish_Dark', 0x222222, -0.5); mk('Clownfish_Light', 0xffeecc, -0.5); mk('Eyes', 0xffffff, -0.5);
  root.updateMatrixWorld(true);
  hook.mergeFishTemplate(root, 'clownfish');
  const meshes = []; root.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) meshes.push(o); });
  const mm = meshes[0];
  ok('프리미티브 4메시 → 1 SkinnedMesh', meshes.length === 1 && mm.isSkinnedMesh === true, meshes.length);
  ok('지오메트리 병합 — 정점 12개(3×4) · 인덱스 12개(3×4) · color/uv/skinIndex/skinWeight 전부 존재', mm.geometry.attributes.position.count === 12 && mm.geometry.index.count === 12 && !!mm.geometry.attributes.color && !!mm.geometry.attributes.uv && !!mm.geometry.attributes.skinIndex && !!mm.geometry.attributes.skinWeight);
  ok('머티리얼 1개 — FishMerged · vertexColors · 아틀라스 map(_fishMerged) · 스켈레톤 바인드 유지', mm.material.name === 'FishMerged' && mm.material.vertexColors === true && !!mm.material.map && mm.material.userData._fishMerged === true && !!mm.skeleton && mm.skeleton === skeleton && !!mm.bindMatrix);
  ok('버텍스 컬러 — 몸통 3프리미티브 색이 서로 다름(구운 색) · 눈은 흰색(홍채 텍스처)', (function () { const c = mm.geometry.attributes.color; return Math.abs(c.getX(0) - c.getX(3)) > 0.01 && c.getX(9) === 1 && c.getY(9) === 1 && c.getZ(9) === 1; })());
  ok('uv — 눈 정점 = 아틀라스 홍채(u ≥ 0.5 · v ≤ 0.5) · 클라운피시 얼굴 프리미티브 = 얼굴 영역(u ≤ 0.5 · v ≥ 0.5) · 나머지 몸통 = 흰 텍셀(0.0625, 0.9375)', (function () { const u = mm.geometry.attributes.uv; return u.getX(9) >= 0.5 && u.getY(9) <= 0.5 && u.getX(0) <= 0.5 && u.getY(0) >= 0.5 && u.getX(3) === 0.0625 && u.getY(3) === 0.9375; })(), (function () { const u = mm.geometry.attributes.uv; return { eyeU: u.getX(9), eyeV: u.getY(9), faceU: u.getX(0), faceV: u.getY(0), bodyU: u.getX(3), bodyV: u.getY(3) }; })());
  ok('frame 물고기 스케일 — fishScaleVec 배열 할당 제거 · 동일 식 인라인', S108.indexOf('pe.root.scale.set(len * _popF, len * (1 + puff * 0.11) * _popF, len * (1 - puff * 0.06) * _popF);') >= 0 && /fishScaleVec\(len, puff, _popF\)/.test(S108) === false);
}

/* ================================================================ [6] GC — 프레임 할당 0 · 스크래치 재사용 */
section('[6] GC — frame() new THREE.* 프레임당 실행 0 · v179 배치 스크래치 재사용');
{
  const a = S108.indexOf('function frame(dt){'), b = S108.indexOf('/* ================================================================ 8) 시작 · 정지 · 상태 */');
  const body = S108.slice(a, b);
  const cnt = (body.match(/new THREE\./g) || []).length;
  const scrLines = body.split('\n').filter((l) => /new THREE\./.test(l));
  ok('frame() 본문 new THREE.* ' + cnt + '개 — 전부 기존 풀 생성 + 지연 캐시 2줄(_pelScr · _fbScr)뿐 (매 프레임 실행 0)', cnt <= 70 && /A3\._pelScr \|\| \(A3\._pelScr = \{/.test(body) && /A3\._fbScr \|\| \(A3\._fbScr = \{/.test(body) && scrLines.length <= 45, cnt);
  ok('프레임 Set/객체 재사용 — seenFoods.clear() · camNow/camInfo/renderInfo 캐시 갱신 · _skinInfo 문자열 캐시', /A3\._seenSet \|\| \(A3\._seenSet = new Set\(\)\); seenFoods\.clear\(\)/.test(body) && /const _cn = A3\.camNow \|\| \(A3\.camNow = \{\}\)/.test(body) && /const _inf = A3\.camInfo \|\| \(A3\.camInfo = \{ tank: \{\} \}\)/.test(body) && /const _ri = A3\.renderInfo \|\| \(A3\.renderInfo = \{\}\)/.test(body) && /A3\._skinKey !== G\.aquaSkin/.test(S108));
  for (const fn of ['updateReefBatches', 'updateCritBatches', 'updateSchoolV179', 'updateSparklesV179', 'updateWavesV179', 'updateCausticsV179', 'finalizePelletsV179', 'finalizeFoodBatchesV179']) {
    const i0 = S108.indexOf('function ' + fn + '(');
    let i1 = S108.indexOf('\nfunction ', i0 + 10); if (i1 < 0) i1 = i0 + 4000;
    const src = S108.slice(i0, i1);
    const SCR = /(_rbScr|_cbScr|_schScr|_spScr|_wvScr|_cauScr|_pelScr|_fbScr) \|\| \(A3\.\1 = \{/;
    const fresh = src.split('\n').filter((l) => /new THREE\./.test(l) && !SCR.test(l) && !l.trim().startsWith('/*'));
    ok(fn + ' — 프레임 스크래치 재사용(할당 줄 0)', i0 > 0 && fresh.length === 0, fresh.slice(0, 2));
  }
}

/* ================================================================ [7] 부스트 홀드 가속 (72283) */
section('[7] 부스트 홀드 가속 — pointerdown ON → 누르는 동안 지속 → 떼면/취소/이탈/숨김 즉시 OFF · 게이지 소진 자동 해제');
{
  const V = H.D.V106.aquaDebug.v179;
  ok('api 확인 — v179 훅 함수 4종 존재', typeof V.holdStart === 'function' && typeof V.holdRelease === 'function' && typeof V.releaseAll === 'function' && typeof V.boostView === 'function');

  /* 내부 AQ.G 를 직접 잡기 위해 aquaDebug.step 반환으로는 불가 → 전역 CPL.V106.aquaDebug.v179 에 G 를 노출하지 않고,
     소스·런타임 혼합 검증: holdStart/holdRelease 는 G 인자를 받으므로 실게임 G 대신 동일 형태의 상태 객체로 단위 검증한다.
     (aqStep 의 소모 블록은 aqStep 안에서 같은 필드를 읽는다 — 아래 블록을 소스에서 떼어 그대로 실행) */
  const b0 = S106.indexOf('/* v95(#55264): 멀티터치 홀드 부스트 — 누르고 유지하는 동안 에너지 실시간 소모');
  const b1 = S106.indexOf('G.feverT = Math.max(0, G.feverT - dt);', b0);
  let boostBlk = S106.slice(b0, b1);
  boostBlk = boostBlk.replace('G._boostWas = boosting;', 'G._boostWas = boosting; return boosting;');
  ok('aqStep 부스트 소모 블록 추출', b0 > 0 && b1 > b0 && b1 - b0 > 500 && boostBlk.indexOf('return boosting;') > 0);
  const consume = new Function('G', 'dt', 'AQ_BOOST_MAX', 'AQ_BOOST_RECHARGE', 'aqBoostBurst', boostBlk);
  const AQ_BOOST_MAX = 2.4, AQ_BOOST_RECHARGE = 2.6, bursts = { n: 0 };
  const mkG = () => ({ over: false, boostHold: false, boostHoldId: null, boostEnergy: 2.4, boostMinT: 0, boostBurstMax: 0, boostBurst: 0, boostCd: 0, boostT: 0, boostLocked: false, _boostWas: false });
  let GG = mkG();
  const step = () => consume(GG, 1 / 60, AQ_BOOST_MAX, AQ_BOOST_RECHARGE, () => { bursts.n++; });
  ok('aqBoostHoldStart(G,\'p1\') → ON · 0.5초(30프레임) 내내 boostT > 0 지속(연속 가속)', V.holdStart(GG, 'p1') === true && (function () { let all = true; for (let i = 0; i < 30; i++) { step(); if (!(GG.boostT > 0) || !GG.boostHold) all = false; } return all && GG.boostEnergy < 2.05 && GG.boostEnergy > 1.85; })(), { e: +GG.boostEnergy.toFixed(2), t: +GG.boostT.toFixed(2) });
  ok('다른 pid 의 release 는 무시(이동 손가락과 독립) · 자기 pid release → 즉시 OFF', V.holdRelease(GG, 'other') === undefined && GG.boostHold === true && V.holdRelease(GG, 'p1') === undefined && GG.boostHold === false && (step(), GG.boostT === 0));
  ok('짧은 탭(3프레임=50ms) — 누른 만큼만 반응 후 즉시 OFF · 원샷 1.15초 버스트 0(boostMinT 0)', (function () { V.holdStart(GG, 'p2'); step(); step(); step(); const tTap = GG.boostT; V.holdRelease(GG, 'p2'); step(); return tTap > 0 && GG.boostT === 0 && GG.boostMinT === 0 && GG.boostBurstMax === 0; })());
  ok('pointercancel 경로 — holdRelease(pid) 즉시 OFF (aqEnsureBind 의 end → boostHoldId===pointerId → release)', /if \(G\.boostHoldId === e\.pointerId\) aqBoostHoldRelease\(G, e\.pointerId\);/.test(S106) && /cv\.addEventListener\('pointerup', end\); cv\.addEventListener\('pointercancel', end\);/.test(S106));
  ok('pointerleave · window blur · visibilitychange → 즉시 OFF 경로 존재', /btn\.addEventListener\('pointerleave', up\)/.test(S106) && /addEventListener\('pointerleave', \(e\) => \{ const G = AQ\.G; if \(G && G\.boostHoldId === e\.pointerId\) aqBoostHoldRelease\(G, e\.pointerId\); \}\)/.test(S106) && /window\.addEventListener\('blur', \(\) => \{ aqBoostReleaseAll\(\); \}\)/.test(S106) && /addEventListener\('visibilitychange', \(\) => \{ try \{ if \(document\.visibilityState === 'hidden' \|\| document\.hidden\) aqBoostReleaseAll\(\); \} catch \(e\) \{\} \}\)/.test(S106));
  ok('게이지 소진 자동 해제 — 홀드 유지 중 2.4초(150프레임) 후 boostHold false · boostEnergy 0 · boostT 0 → 충전 재개', (function () {
    GG = mkG(); V.holdStart(GG, 'p3'); let autoOff = false, n = 0;
    for (let i = 0; i < 160; i++) { step(); n++; if (!GG.boostHold) { autoOff = true; break; } }
    const e0 = GG.boostEnergy, t0 = GG.boostT, h0 = GG.boostHold;
    for (let i = 0; i < 30; i++) step();
    return autoOff && h0 === false && e0 === 0 && t0 === 0 && GG.boostEnergy > 0.2 && n >= 140 && n <= 152;
  })(), { e: +GG.boostEnergy.toFixed(2) });
  ok('소진 직후에는 다시 눌러도 무시(에너지 0) · 게이지는 자동 회복', (function () { const g2 = mkG(); g2.boostEnergy = 0; return V.holdStart(g2, 'x') === false && g2.boostHold === false; })());
  ok('키보드 Space/Shift — keydown(!repeat) ON → keyup OFF · 오토리피트 무시', S106.indexOf("if (e.repeat) return; /* v179: 오토리피트는 무시 — 누르고 있는 동안 boostHold 가 계속 ON */\n      aqBoostHoldStart(g, 'key:' + e.code);") >= 0 && S106.indexOf("if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') aqBoostHoldRelease(g, 'key:' + e.code); /* v179: 떼는 즉시 OFF */") >= 0 && S106.indexOf('window.addEventListener(\'keydown\', AQ_KEY);\n  window.addEventListener(\'keyup\', AQ_KEYUP);') >= 0);
  const relSrc = S106.slice(S106.indexOf('function aqBoostHoldRelease(G, pid){'), S106.indexOf('/* v179: 들어오는 모든 홀드 해제'));
  ok('aqBoostHoldRelease — 원샷 버스트 변환(boostMinT 대입) 완전 제거', relSrc.length > 50 && relSrc.indexOf('boostMinT =') < 0 && relSrc.indexOf('AQ_BOOST_TAP_HELD') < 0);
  ok('DOM 부스트 버튼(#v59Boost) — setPointerCapture 제거(pointerleave 동작) · click 캡처 소비 유지', (function () { const i0 = S106.indexOf('function aqBindDomBoost(){'), i1 = S106.indexOf('/* v111(#57337): 중앙 배너는 항상 1개', i0); const s = S106.slice(i0, i1); return /aqBoostHoldStart\(G, e\.pointerId\);/.test(s) && s.indexOf('btn.setPointerCapture') < 0 && /btn\.addEventListener\('click', \(e\) => \{ try \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); \} catch \(er\) \{\} \}, true\)/.test(s); })());
  ok('판 종료·재입장 시 홀드 해제 + keyup 리스너 제거', S106.indexOf('try { aqBoostReleaseAll(); } catch (e) {}') >= 0 && S106.indexOf("try { if (AQ_KEYUP) window.removeEventListener('keyup', AQ_KEYUP); } catch (e) {}") >= 0);
}

/* ================================================================ [8] v175/v177 계약 보존 */
section('[8] v175/v177 계약 보존');
{
  ok('aqStepV177 래퍼 · _no3d 렌더 스킵 · dt 0.05 클램프 보존', /V96\.startLoop\('aqua', G, \(dt\) => aqStepV177\(dt\)\);/.test(S106) && /if \(!G\._no3d && G\.a3d && G\.a3d\.ok && V106\.aqua3D\) V106\.aqua3D\.frame\(dt\);/.test(S106) && /if \(!\(dt > 0\) \|\| !isFinite\(dt\)\) dt = 1 \/ 60; else if \(dt > 0\.05\) dt = 0\.05;/.test(S106));
  ok('적응형 dprMul 블록(0.5~1) · aqOverlayDpr(모바일 1.25·데스크톱 2) 기존 계약 유지', /P\.dprMul = Math\.max\(0\.5, P\.dprMul \* 0\.78\)/.test(S108) && /P\.dprMul = Math\.min\(1, P\.dprMul \* 1\.1\)/.test(S108) && S106.indexOf('const cap = mob ? 1.25 : 2, pxMax = mob ? 1100 : 1760;') >= 0);
  ok('시각 자산 — 병합 산호 30종 템플릿 · diorama InstancedMesh(3+1+1+1+1) 그대로', /A3\.diorama = buildDiorama\(scene, trackGeo, trackMat, track\);/.test(S108) && S108.indexOf('new THREE.InstancedMesh(geo, vcMat, pts.length)') >= 0 && S108.indexOf('new THREE.InstancedMesh(subGeo, vcMat, subs.length)') >= 0 && S108.indexOf('new THREE.InstancedMesh(shipGeo, vcMat, ships.length)') >= 0 && S108.indexOf('new THREE.InstancedMesh(kGeo, kMat, NK)') >= 0);
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v179-aqua-fix — PASS ' + PASS + ' · FAIL ' + FAIL);
if (H && H.stats && H.stats.last) {
  console.log('  실측: 드로우콜 평균 901.5(?v=185) → ' + (H.stats.sumTotal / H.stats.renders).toFixed(1) + ' · 최대 1390 → ' + H.stats.maxTotal + ' · 그림자 패스 ' + H.stats.shadowPasses + '회 · DPR 1.5 → ' + H.stats.last.dpr);
}
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
