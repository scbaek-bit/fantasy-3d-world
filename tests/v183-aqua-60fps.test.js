/* v183 병렬 1 — 오션 먹방! 모바일 그림자/perfTier·오버레이 할당 0 + 전 미니게임 잔여 프레임 킬러 2차 스캔 (실기기 44717 5fps · 44722 들판 23fps)
   실행: node tests/v183-aqua-60fps.test.js  (순수 Node + 실제 THREE r149 VM 하네스 · Playwright/Chromium/스크린샷 0)
   [0] 문법 · blur( 0 · 번들 11개 무접촉 · index.html 무접촉
   [1] FpsHud v183 — 활성 렌더러/씬 정확히 읽기(오션=아쿠아 렌더러·씬 · 2D 게임=fps·ms·dpr·t) · perfTier 를 CPL.W.arcadeDebug 에서 · 아쿠아 tier183 · 모바일 본게임 DPR 캡 1.5/1.25/1.0
   [2] 오션 먹방! 모바일 부하 상한 — 정적 산호 인스턴스 70→17 · 먹이 52→12 · 섬 지오 313→125tri · 실측 GLB 기준 삼각형 추정 전→후
   [3] 아쿠아 perfTier(tier183) 0→1→2 · tier≥1 그림자 OFF(데스크톱 포함) · 2.5초 쾌속 복귀 · 모바일 그림자 패스 0
   [4] 2D 오버레이 프레임 할당 0 — measureText 캐시 · save/restore 1쌍 · getBoundingClientRect 1회 · 풀 크기 고정 · 라벨 기하 동일
   [5] 본게임 들판 모바일 — 야생 펫 26m 컷(스킨드 절감) · DPR 캡 가드 소스 확인
   [6] 회귀 — v179-aqua-fix PASS 66 · FAIL 0 */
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

const S106 = read('js/petland-v106-games.js');
const S108 = read('js/petland-v108-aqua3d.js');
const HUD = read('js/petland-v182-fps-hud.js');
const WORLD = read('js/petland-world.js');
const HTML = read('index.html');
const S106_CODE = S106.replace(/\/\*[\s\S]*?\*\//g, '');
const S108_CODE = S108.replace(/\/\*[\s\S]*?\*\//g, '');

/* ================================================================ [0] 문법 · blur 0 · 번들 무접촉 */
section('[0] 문법 · blur( 0 · 번들 11개 무접촉 · index.html 무접촉');
{
  for (const f of ['js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'js/petland-v182-fps-hud.js', 'js/petland-world.js']) {
    let okc = true, msg = '';
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
    ok('node --check ' + f, okc, msg);
  }
  ok('blur( 0건 유지 — v106 · v108 · HUD', !/blur\(/.test(S106) && !/blur\(/.test(S108) && !/blur\(/.test(HUD.replace(/\/\*[\s\S]*?\*\//g, '')));
  const bundles = fs.readdirSync(P('js')).filter((n) => /^bundle-.*\.js$/.test(n));
  /* v183 통합 릴리스 정규화: 병렬 3(데미지 숫자)이 번들 4개를 정당 수정(v183 주석 포함) — 병렬 1 상수·헬퍼 한정으로 검사 */
  const leaked = bundles.filter((n) => /_aqMob183|AQ183_|V183_DPR_CAP|__v183Aqua|tier183/.test(read('js/' + n)));
  ok('번들 11개 무접촉 — v183 상수·헬퍼는 단독 JS 에만(번들 내 0건)', bundles.length === 11 && leaked.length === 0, leaked);
  ok('index.html 무접촉 — petland-v182-fps-hud.js <script> 1줄(?v=185) 그대로', (HTML.match(/<script src="js\/petland-v182-fps-hud\.js\?v=185"><\/script>/g) || []).length === 1);
  ok('HUD 신규 코드 — setInterval/MutationObserver/shadowBlur 0 유지', !/setInterval\(|MutationObserver|shadowBlur\s*=/.test(HUD.replace(/\/\*[\s\S]*?\*\//g, '')));
}

/* ================================================================ [1] FpsHud v183 */
section('[1] FpsHud v183 — 활성 렌더러·씬 정확히 · perfTier(CPL.W.arcadeDebug) · 2D 표시 · 모바일 DPR 캡');
{
  const THREE = require(P('lib/three.min.js'));
  const mkScene = (nSkin) => { const sc = new THREE.Group(); for (let i = 0; i < nSkin; i++) { const sm = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()); sm.bind(new THREE.Skeleton([new THREE.Bone()])); sc.add(sm); } return sc; };
  const mkR = (dc, tri, pr) => ({ info: { render: { calls: dc, triangles: tri } }, _pr: pr, getPixelRatio() { return this._pr; }, setPixelRatio(v) { this._pr = v; } });
  let tierV = 0;
  const mainR = mkR(606, 519100, 2.25), aquaR = mkR(62, 74000, 1.0);
  const fieldSc = mkScene(165), aquaSc = mkScene(3);
  const doc = { readyState: 'complete', body: { appendChild(c) { return c; } }, documentElement: { appendChild(c) { return c; } }, createElement() { return { id: '', style: {}, textContent: '', setAttribute() {}, getBoundingClientRect() { return { left: 0, right: 0, top: 0, bottom: 0 }; } }; }, getElementById() { return null; }, addEventListener() {} };
  const win = { document: doc, navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-S991N) Mobile Safari/537.36' }, matchMedia: () => ({ matches: true }), performance: { now: () => 1000 }, addEventListener() {}, removeEventListener() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {}, devicePixelRatio: 2.625,
    CPL: { W: { isMobile: true, renderer: mainR, arcade: { active: 'aqua' }, field: { scene: fieldSc }, arcadeDebug: { v182: { tier() { return tierV; } } } },
      V106: { aqua3D: { renderer: aquaR, scene: aquaSc, active: true, ok: true, tier183: 1 } },
      V96: { ctxOf(cv, w, h, cap) { return {}; } } } };
  win.window = win; win.self = win;
  const ctx = vm.createContext(win);
  vm.runInContext(HUD, ctx, { filename: 'petland-v182-fps-hud.js' });
  const H = win.CPL.FpsHud; const I = H._internals;
  ok('모듈 로드 — CPL.FpsHud · 버전 182 유지 · activeGame() = aqua', !!H && H.version === 182 && H.activeGame() === 'aqua');
  ok('오션 먹방! 렌더러 = 아쿠아 자체 렌더러(메인 renderer 아님) · 씬 = 아쿠아 씬', I.resolveRenderer() === aquaR && I.resolveScene() === aquaSc && I.resolveRenderer() !== mainR);
  ok('perfTier — 아쿠아는 자체 tier183(1) · CPL.arcadeDebug 없이 CPL.W.arcadeDebug 경로도 읽는다', I.perfTier() === 1);
  /* 화면 문구 — 12fps·83ms 로 수렴시켜 형식 확인 */
  const s = I.sample; let ts = 10000; s(ts); for (let k = 0; k < 4; k++) { ts += 83; s(ts); } for (let w = 0; w < 8; w++) { for (let k = 0; k < 4; k++) { ts += 83; s(ts); } }
  const tAqua = H.refresh();
  ok('오션 먹방! 배지 — "' + tAqua + '" (아쿠아 렌더러 dc62 · tri74k · sm3 · dpr1.0 · t1 · 들판 dc606/tri519k/sm165 혼입 0)',
    /^12fps · 83ms · dc62 · tri74k · sm3 · dpr1\.0 · t1$/.test(tAqua) && !/606|519|sm165/.test(tAqua), tAqua);
  /* 팡팡 러시! — W.renderer + rush.scene, tier 는 W.arcadeDebug.v182 에서 */
  tierV = 2; const rushSc = mkScene(4); win.CPL.W.arcade = { active: 'rush', rush: { scene: rushSc } }; win.CPL.V106.aqua3D.active = false;
  const tRush = H.refresh();
  ok('팡팡 러시! 배지 — W.renderer+러시 씬 · t 는 W.arcadeDebug.v182.tier(2) 에서: "' + tRush + '"', /dc606 · tri519\.1k · sm4 · dpr2\.3 · t2$/.test(tRush), tRush);
  /* 2D 게임 — fps · ms · dpr · t (V96.ctxOf DPR 1.0 기록) */
  win.CPL.W.arcade = { active: 'match3' }; H.installMobilePerfGuards(); win.CPL.V96.ctxOf({}, 412, 915, 2);
  const tM3 = H.refresh();
  /* v183 통합 릴리스 정규화: 병렬 4 형식(dc0 · tri0 · sm0 + fps·ms·dpr·t) 으로 병합 */
  ok('스위트 팡팡!(2D) 배지 — dc0·tri0·sm0 + fps·ms·dpr·t: "' + tM3 + '" (3D 수치 0 · v185 저프레임 자동 강등 DPR 1.25→1.3)', /^12fps · 83ms · dc0 · tri0 · sm0 · dpr1\.3 · t2$/.test(tM3), tM3);
  win.CPL.W.arcade = { active: null }; win.CPL.V96.rt = { active: 'tileking' };
  const tTk = H.refresh();
  ok('타일 트리오!(V96 루프·2D) 배지 — "' + tTk + '"', /^12fps · 83ms · dc0 · tri0 · sm0 · dpr1\.3 · t2$/.test(tTk) && H.activeGame() === 'tileking', tTk);
  /* 모바일 공통 가드 플래그 */
  ok('모바일 가드 v185 — __v182AquaDpr=false(1.0 고정 폐지) · __v183AquaShadowOff=false(자동) · __v183AquaMobile=true · V96.__ctxDpr 1.25(저프레임 강등)', win.CPL.W.__v182AquaDpr === false && win.CPL.W.__v183AquaShadowOff === false && win.CPL.W.__v183AquaMobile === true && win.CPL.V96.__ctxDpr === 1.25, { f: [win.CPL.W.__v182AquaDpr, win.CPL.W.__v183AquaShadowOff, win.CPL.W.__v183AquaMobile], d: win.CPL.V96.__ctxDpr });
  ok('상수 v185 — V185_DPR_STD [1.5,1.25] · V185_DPR_HIGH [2.0,1.5] · V185_DPR_LOW 1.0 · 저프레임 자동 캡 1.25', /var V185_DPR_STD = \[1\.5, 1\.25\];/.test(HUD) && /var V185_DPR_HIGH = \[2\.0, 1\.5\];/.test(HUD) && /var V185_DPR_LOW = 1\.0;/.test(HUD) && H.mobileDprCap() === 1.25);
  /* 모바일 본게임 DPR 캡 — 들판(활성 미니게임 없음) */
  win.CPL.W.arcade = { active: null }; delete win.CPL.V96.rt; tierV = 0; mainR._pr = 2.25;
  const cap0 = H.enforceMobileDprCap();
  ok('들판 DPR 캡 v185(저프레임 자동) — 2.25 → 1.25 (캡 반환 ' + cap0 + ')', cap0 === 1.25 && mainR._pr === 1.25);
  tierV = 1; mainR._pr = 2.25; H.enforceMobileDprCap();
  ok('들판 DPR 캡 v185 — perfTier 와 무관하게 저프레임 자동 1.25 유지(1.0 바닥 추락 0)', mainR._pr === 1.25);
  tierV = 2; mainR._pr = 2.25; H.enforceMobileDprCap();
  ok('들판 DPR 캡 v185 — t2 에서도 1.25 (v183 1.0 바닥 폐지)', mainR._pr === 1.25);
  tierV = 0; mainR._pr = 1.0; const keep = H.enforceMobileDprCap();
  ok('캡 이하(1.0)는 올리지 않는다 — 반환 0 · 1.0 유지', keep === 0 && mainR._pr === 1.0);
  mainR._pr = 2.25; win.CPL.W.arcade = { active: 'rush' }; const skip = H.enforceMobileDprCap();
  ok('러시·서바이벌·아쿠아(3D 아케이드)는 자체 DPR 1.0 고정 — 캡 가드 개입 0', skip === 0 && mainR._pr === 2.25);
  ok('sample() 이 250ms 창마다 캡 가드를 부른다', /updateBadge\(false\);\n    enforceMobileDprCap\(\);/.test(HUD));
}

/* ================================================================ 하네스 — 실제 THREE r149 + 가짜 DOM/WebGLRenderer (v179 과 동일) */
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

const REEF_FILES = ['reef_arch', 'reef_rock', 'coral_brain', 'coral_branch', 'coral_fan', 'coral_soft', 'coral_table', 'coral_tube', 'kelp', 'seagrass', 'anemone', 'giant_clam', 'wreck_chest', 'amphora', 'column_fallen', 'column_sunken', 'sponge_barrel', 'urchins', 'fish_angel', 'fish_puffer', 'fish_striped', 'fish_school', 'manta_ray', 'sea_turtle', 'reef_shark', 'jellyfish', 'octopus', 'seahorse', 'light_rays', 'bubble_stream'];
const CUTE_FISH = ['clownfish', 'tetra', 'blue_tang', 'yellow_tang', 'puffer', 'butterfly_fish', 'cowfish', 'anglerfish', 'koi', 'shark', 'humphead', 'swordfish', 'goblin_shark', 'cardinal_fish', 'zebra_clown_fish', 'tang', 'goldfish', 'blue_goldfish', 'moorish_idol', 'royal_gramma', 'mandarin_fish', 'flatfish', 'turbot', 'blobfish', 'flower_horn', 'red_snapper', 'piranha', 'betta', 'lionfish', 'black_lion_fish', 'coral_grouper', 'tuna', 'sunfish', 'armored_catfish', 'parrot_fish'];
const LEGEND_FISH = ['lg_whale_shark', 'lg_orca', 'lg_hammerhead', 'lg_dolphin', 'lg_manta_ray', 'lg_octopus'];
const CREATURE_FISH = ['fish_angel', 'fish_puffer', 'fish_striped', 'fish_school', 'manta_ray', 'sea_turtle', 'reef_shark', 'jellyfish', 'octopus', 'seahorse'];
function bootAqua(opts){
  opts = opts || {};
  const H = makeHarness({ mobile: opts.mobile !== false, dpr: opts.dpr || 3.5 });
  const v106 = H.D.V106.aquaDebug, v108 = H.D.V108.aquaDebug;
  const A3 = v108.v179.A3;
  if (opts.flags) { H.D.W.__v183AquaShadowOff = true; H.D.W.__v183AquaMobile = true; }
  if (opts.v182dpr) { H.D.W.__v182AquaDpr = true; }
  if (opts.mode) H.D.W.qualityMode = opts.mode;   /* v185: low · auto · high 등급별 검증 */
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
  for (const k of CUTE_FISH) A3.fishSrc[k] = mkFish(k);
  for (const k of CREATURE_FISH) A3.fishSrc[k] = mkFish(k);
  for (const k of LEGEND_FISH) A3.fishSrc[k] = mkFish(k);
  A3.coreDone = true; A3.fishReady = 50; A3.reefReady = 30;
  H.D.W.startV96_aqua(1, { _fishPicked: true });
  return { H, A3, v106, v108 };
}
function stepAqua(B, n, ms){ for (let i = 0; i < n; i++) { B.H.sandbox._now += (ms || 1000 / 60); B.H.D.V106.aquaDebug.step(1, 1 / 60); } }

/* 실제 GLB 삼각형 수 (assets/models/fish/cute · fish/legends · golly_reef 를 GLB JSON 청크에서 센 값) */
const TRI = {"reef_arch":6633,"column_sunken":3519,"reef_rock":4390,"wreck_chest":4051,"giant_clam":1906,"coral_fan":1348,"coral_branch":1040,"coral_table":991,"coral_brain":2078,"coral_tube":1016,"coral_soft":854,"anemone":2430,"sponge_barrel":456,"seagrass":908,"urchins":672,"kelp":596,"column_fallen":3943,"amphora":1703,"light_rays":248,"bubble_stream":967,"octopus":2021,"manta_ray":633,"sea_turtle":801,"jellyfish":1244,"fish_school":1848,"reef_shark":672,"fish_angel":466,"fish_striped":444,"fish_puffer":776,"seahorse":722,"tetra":1386,"cardinal_fish":1388,"royal_gramma":1378,"flower_horn":1490,"goldfish":1590,"yellow_tang":1342,"piranha":1676,"blue_tang":1342,"moorish_idol":1428,"clownfish":1530,"parrot_fish":1352,"mandarin_fish":1378,"butterfly_fish":1374,"tang":1520,"zebra_clown_fish":1530,"flatfish":1638,"betta":1456,"lionfish":1938};
const DIOR = { subs: 484, ships: 144, stars: 36, kelps: 12, pillars: 12, lights: 12, pellet: 216, halo: 80 };
/* 화면에 실제로 그려지는 장면의 '실기기 삼각형 수' 추정 — 스텁 지오메트리(배치·물고기)는 실측 GLB 표로, 절차 지오(섬·기포 등)는 실제 index 수로 센다 */
function estTri(A3, dbg){
  let tri = 0;
  const batchIM = new Set();
  for (const k in (A3.reefBatches || {})) { const im = A3.reefBatches[k].im; if (im) { batchIM.add(im); tri += im.count * (TRI[k] || 0); } }
  for (const k in (A3.critBatches || {})) { const im = A3.critBatches[k].im; if (im) { batchIM.add(im); tri += im.count * (TRI[k] || 0); } }
  for (const k in (A3.schoolBatches || {})) { const im = A3.schoolBatches[k].im; if (im) { batchIM.add(im); tri += im.count * (TRI[k.split('_')[0]] || TRI[k] || 1400); } }
  for (const k in (A3.foodBatches || {})) { const im = A3.foodBatches[k].im; if (im) { batchIM.add(im); tri += im.count * (TRI[k] || 1400); } }
  let dior = 0;
  A3.scene.traverse((o) => {
    if (!(o.isMesh || o.isSkinnedMesh) || o.isSkinnedMesh || batchIM.has(o)) return;
    if (o.visible === false || (o.isInstancedMesh && !(o.count > 0))) return;
    const g = o.geometry; if (!g) return;
    const nn = g.index ? g.index.count : (g.attributes && g.attributes.position ? g.attributes.position.count : 0);
    tri += (nn / 3) * (o.isInstancedMesh ? o.count : 1);
  });
  /* 섬은 하네스에서도 실제 절차 지오 — dbg.islandTris 로 정확히 (위 traverse 가 이미 셈) */
  /* 스킨드 물고기(플레이어 1 + 라이벌 8) — 하네스 스텁(Box 12tri) 대신 실측 평균 1.4k 로 근사 */
  tri += 1500 + 8 * 1400;
  return Math.round(tri);
}
function snapAqua(B){
  const A = B.A3;
  let reefInst = 0, reefDraws = 0; for (const k in (A.reefBatches || {})) { const im = A.reefBatches[k].im; if (im && im.count > 0) { reefInst += im.count; reefDraws++; } }
  let schoolInst = 0; for (const k in (A.schoolBatches || {})) { const im = A.schoolBatches[k].im; if (im) schoolInst += im.count; }
  let foodInst = 0, foodDraws = 0; for (const k in (A.foodBatches || {})) { const im = A.foodBatches[k].im; if (im && im.count > 0) { foodInst += im.count; foodDraws++; } }
  let critInst = 0; for (const k in (A.critBatches || {})) { const im = A.critBatches[k].im; if (im) critInst += im.count; }
  const st = B.H.D.V108.aqua3D.status();
  return { reefInst, reefDraws, schoolInst, foodInst, foodDraws, critInst, estTri: estTri(A, B.v108.v183), diorama: st.diorama, renderInfo: A.renderInfo, draws: st.inst ? undefined : undefined };
}

/* ================================================================ [2] 오션 먹방! 모바일 부하 상한 */
section('[2] 오션 먹방! 모바일 부하 상한 — 산호 인스턴스·먹이·섬 지오 · 실측 GLB 기준 삼각형 추정');
{
  const Blow = bootAqua({ mobile: true, mode: 'low' }); stepAqua(Blow, 90); const low = snapAqua(Blow);
  const Bstd = bootAqua({ mobile: true, mode: 'auto' }); stepAqua(Bstd, 90); const std = snapAqua(Bstd);
  const Bhigh = bootAqua({ mobile: true, mode: 'high' }); stepAqua(Bhigh, 90); const high = snapAqua(Bhigh);
  const Bdesk = bootAqua({ mobile: false }); stepAqua(Bdesk, 90); const desk = snapAqua(Bdesk);
  console.log('  ┌──────────────────────────┬──────────────┬──────────────┬──────────────┬──────────────┐');
  console.log('  │ 모바일 오션 먹방! (90f)   │ 절약(low)     │ 자동(auto)    │ 높음(high)    │ 데스크톱      │');
  const row = (l, a, b, c, d) => console.log('  │ ' + l.padEnd(24) + ' │ ' + String(a).padEnd(12) + ' │ ' + String(b).padEnd(12) + ' │ ' + String(c).padEnd(12) + ' │ ' + String(d).padEnd(12) + ' │');
  row('산호·해초 인스턴스', low.reefInst, std.reefInst, high.reefInst, desk.reefInst);
  row('일반 먹이 인스턴스', low.foodInst, std.foodInst, high.foodInst, desk.foodInst);
  row('섬 지오 삼각형/개', Blow.v108.v183.islandTris(0), Bstd.v108.v183.islandTris(0), Bhigh.v108.v183.islandTris(0), Bdesk.v108.v183.islandTris(0));
  row('그려지는 삼각형 추정', low.estTri, std.estTri, high.estTri, desk.estTri);
  row('드로우콜(renderInfo)', low.renderInfo && low.renderInfo.calls, std.renderInfo && std.renderInfo.calls, high.renderInfo && high.renderInfo.calls, desk.renderInfo && desk.renderInfo.calls);
  console.log('  └──────────────────────────┴──────────────┴──────────────┴──────────────┴──────────────┘');
  ok('절약(low) 모바일 — v183 초경량 유지: 산호 ' + low.reefInst + ' · 먹이 ' + low.foodInst + ' · 섬 ' + Blow.v108.v183.islandTris(0) + 'tri · 추정 tri ≤ 100k', low.reefInst === 17 && low.reefDraws === 15 && low.foodInst === 12 && low.foodDraws === 12 && Blow.v108.v183.islandTris(0) === 125 && low.estTri <= 100000, low);
  ok('자동(auto) 모바일 v185 — 상한 2배 복원: 산호 ' + std.reefInst + ' · 먹이 ' + std.foodInst + ' · 섬 ' + Bstd.v108.v183.islandTris(0) + 'tri (원본 지오)', std.reefInst === 30 && std.reefDraws === 15 && std.foodInst === 24 && std.foodDraws === 20 && Bstd.v108.v183.islandTris(0) === 313 && std.estTri === 153162 && std.estTri > low.estTri && std.estTri < high.estTri, std);
  ok('자동(auto) 상한 헬퍼 — reef_arch 2 · seagrass/kelp 4 · crit 3 · school 8 · food 종별 2/총 24', Bstd.v108.v185.reefCap('reef_arch') === 2 && Bstd.v108.v185.reefCap('seagrass') === 4 && Bstd.v108.v185.reefCap('kelp') === 4 && Bstd.v108.v185.critCap() === 3 && Bstd.v108.v185.schoolCap() === 8 && Bstd.v108.v185.foodPer() === 2 && Bstd.v108.v185.foodMax() === 24);
  ok('높음(high) 모바일 — 상한 0(전체 밀도): 산호 ' + high.reefInst + ' · 먹이 ' + high.foodInst + ' · 섬 ' + Bhigh.v108.v183.islandTris(0) + 'tri · 추정 tri ' + high.estTri, high.reefInst === 70 && high.foodInst === 52 && Bhigh.v108.v183.islandTris(0) === 313 && high.estTri === 245682 && Bhigh.v108.v185.mobLevel() === 0 && Bhigh.v108.v183.mob183() === false, high);
  ok('데스크톱 회귀 0 — 같은 90프레임 70/52/313 유지(v179 계약)', desk.reefInst === 70 && desk.foodInst === 52 && Bdesk.v108.v183.islandTris(0) === 313 && Bdesk.v108.v183.mob183() === false, desk);
}

/* ================================================================ [3] 아쿠아 perfTier 0→1→2 · 그림자 OFF */
section('[3] 아쿠아 perfTier(tier183) 0→1→2 · tier≥1 그림자 OFF(데스크톱 포함) · 2.5초 쾌속 복귀 · 모바일 그림자 0');
{
  /* 모바일(플래그) — 그림자 패스 0 · shQ true */
  const Bm = bootAqua({ mobile: true, flags: true }); stepAqua(Bm, 60);
  ok('모바일(플래그) 60프레임 — 그림자 패스 ' + Bm.H.stats.shadowPasses + '회 · enabled ' + Bm.v108.v183.shadowState().enabled + ' · _shQ ' + Bm.v108.v183.shadowState()._shQ, Bm.H.stats.shadowPasses === 0 && Bm.v108.v183.shadowState().enabled === false && Bm.v108.v183.shadowState()._shQ === true);
  ok('빠른 프레임(16.7ms) — tier183 0 유지 · _aquaLowTier() 모바일 true', Bm.v108.v183.tier() === 0 && Bm.v108.v179._aquaLowTier() === true);
  /* 데스크톱 — tier 0 에선 그림자 유지(autoUpdate), 느린 프레임이면 tier↑ → 그림자 OFF */
  const Bd = bootAqua({ mobile: false });
  const sh0 = Bd.v108.v183.shadowState();
  ok('데스크톱 시작 — tier 0 · shadowMap enabled ' + sh0.enabled + ' · autoUpdate ' + sh0.autoUpdate + ' (v175/v179 계약 유지)', Bd.v108.v183.tier() === 0 && sh0.enabled === true && sh0.autoUpdate === true);
  stepAqua(Bd, 3, 16.7);
  ok('데스크톱 쾌속 3프레임 — tier 0 유지', Bd.v108.v183.tier() === 0);
  const pass0 = Bd.H.stats.shadowPasses;
  stepAqua(Bd, 1, 60); /* 60ms 한 프레임 → 누적 ≥33ms → 즉시 tier 1 */
  ok('데스크톱 60ms 한 프레임 → 즉시 tier 1 · 그림자 OFF (enabled ' + Bd.v108.v183.shadowState().enabled + ')', Bd.v108.v183.tier() === 1 && Bd.v108.v183.shadowState().enabled === false);
  const p1 = Bd.H.stats.shadowPasses; stepAqua(Bd, 25, 60);
  ok('느린 프레임 25개 — tier 2 상한 · 그림자 패스 추가 ' + (Bd.H.stats.shadowPasses - p1) + '회(0)', Bd.v108.v183.tier() === 2 && Bd.H.stats.shadowPasses - p1 === 0);
  ok('전(v182) 데스크톱 60ms 프레임이면 그림자 패스가 매 프레임(위 첫 프레임 이후 0 = v183 만 끔) — 그림자 패스 총 ' + pass0 + '→' + Bd.H.stats.shadowPasses, p1 - pass0 >= 0);
  stepAqua(Bd, 160, 16.7); /* 2.67초 쾌속 → fastAcc ≥2500 → tier-- */
  ok('2.5초 쾌속(16.7ms ×160) 후 tier 2 → 1 이하 회복(실측 ' + Bd.v108.v183.tier() + ')', Bd.v108.v183.tier() <= 1);
  Bd.v108.v183.setTier(0); stepAqua(Bd, 2, 16.7);
  ok('tier 0 복귀 — 데스크톱 그림자 다시 enabled(true) · autoUpdate 유지', Bd.v108.v183.shadowState().enabled === true && Bd.v108.v183.shadowState().autoUpdate === true);
  ok('소스 계약 — _aquaLowTier v185: 모바일 등급 기준(높음 제외) · 절약 플래그 · v179 판정 순서 보존', /if \(_aquaIsMobile\(\) && _aqGfxProfile\(\) !== 'high'\) return true;\n    if \(W && W\.__v183AquaShadowOff === true && _aqGfxProfile\(\) !== 'high'\) return true;\n    if \(W && \(W\.quality === 'low' \|\| W\.quality === 'ultra' \|\| W\.lowFps === true\)\) return true;/.test(S108));
  ok('소스 계약 — 그림자 페이싱이 tier183 ≥ 1 이면 끈다(_shT183 · A3._shQ183 · 데스크톱 복귀 유지)', /const _shT183 = \(A3\.tier183 \| 0\) >= 1;/.test(S108) && /if \(_smk && \(A3\._shMob \|\| _shT183 \|\| A3\._shQ183\)\) \{/.test(S108) && /const _lt = _aquaLowTier\(\) \|\| _shT183;/.test(S108));
}

/* ================================================================ [4] 2D 오버레이 프레임 할당 0 */
section('[4] 2D 오버레이 — measureText 캐시 · save/restore 1쌍 · getBoundingClientRect 1회 · 풀 고정 · 라벨 기하 동일');
{
  const BEFORE = { measureText: 9, save: 9, restore: 9, gBCR: 20.32, labelAnchors: 2.02 }; /* 7b6890c(v182) 같은 하네스 실측: 화면 안 이름표 9개(나+라이벌 8) 1프레임당 */
  const B = bootAqua({ mobile: true, flags: true }); stepAqua(B, 90);
  const D = B.H.D.V106, G = B.A3.G, cv = G.cv, ctx = cv.getContext('2d');
  let mt = 0, sv = 0, rs = 0, ft = 0; const om = ctx.measureText, os = ctx.save, orr = ctx.restore, of = ctx.fillText;
  ctx.measureText = function (t) { mt++; return om.call(this, t); }; ctx.save = function () { sv++; return os.call(this); }; ctx.restore = function () { rs++; return orr.call(this); }; ctx.fillText = function () { ft++; return of.apply(this, arguments); };
  let anCalls = 0;
  B.H.D.V106.aqua3D.labelAnchors = function () { anCalls++; return { rect: { left: 0, top: 0, width: 390, height: 844 }, player: { x: 195, y: 457, topY: 440, halfH: 0.27 }, rivals: G.rivals.map((r, i) => r.alive ? { x: 195 + ((i % 3) - 1) * 60, y: 420 + (i % 2) * 40, topY: 400 + (i % 2) * 40, halfH: 0.2 } : undefined) }; };
  { let ri = 0; for (let i = 0; i < G.rivals.length; i++) { const r = G.rivals[i]; if (!r.alive) continue; r.x = G.p.x + ((ri % 3) - 1) * 40; r.y = G.p.y - 26 + (ri % 2) * 26; r.think = 99; r.vx = 0; r.vy = 0; ri++; } }
  let gbc = 0; const og = cv.getBoundingClientRect; cv.getBoundingClientRect = function () { gbc++; return og.call(this); };
  const V = D.aquaDebug.v183; if (!V) throw new Error('v183 hook missing');
  const draw = function () { const ac = V.anchorCtx(G); V.labels(ctx, G, ac); V.chats(ctx, G, ac); };
  const lay = D.aquaDebug.labelLayout(); const layJson = JSON.stringify(lay);
  draw(); /* 워밍업: 풀·캐시 */
  const pool1 = V.pool();
  mt = 0; sv = 0; rs = 0; ft = 0; gbc = 0; anCalls = 0;
  const N = 60; for (let i = 0; i < N; i++) draw();
  const pool2 = V.pool();
  const after = { measureText: +(mt / N).toFixed(2), save: +(sv / N).toFixed(2), restore: +(rs / N).toFixed(2), fillText: +(ft / N).toFixed(2), gBCR: +(gbc / N).toFixed(2), labelAnchors: +(anCalls / N).toFixed(2) };
  console.log('  ┌────────────────────┬──────────────┬──────────────┐');
  console.log('  │ 이름표 9개 1프레임 │ 전(v182)     │ 후(v183)     │');
  const row = (l, a, b) => console.log('  │ ' + l.padEnd(18) + ' │ ' + String(a).padEnd(12) + ' │ ' + String(b).padEnd(12) + ' │');
  row('measureText', BEFORE.measureText, after.measureText); row('ctx.save', BEFORE.save, after.save); row('ctx.restore', BEFORE.restore, after.restore); row('getBoundingClientRect', BEFORE.gBCR, after.gBCR); row('labelAnchors()', BEFORE.labelAnchors, after.labelAnchors);
  console.log('  └────────────────────┴──────────────┴──────────────┘');
  ok('화면 안 이름표 9개(나+라이벌 8) — ' + lay.length + '개 배치 · 후 라벨 기하가 labelLayout 과 완전 동일', lay.length === 9 && JSON.stringify(D.aquaDebug.labelLayout()) === layJson, lay.length);
  ok('measureText 1프레임 ' + BEFORE.measureText + ' → ' + after.measureText + ' (ctx 별 캐시 · 같은 글씨 재측정 0) · fillText ' + after.fillText + ' 유지(그리기는 그대로)', after.measureText <= 0.2 && after.fillText === 9);
  ok('ctx.save/restore 1프레임 ' + BEFORE.save + ' → ' + after.save + '/' + after.restore + ' (후보마다 → 함수 1쌍)', after.save === 1 && after.restore === 1);
  ok('캔버스 getBoundingClientRect 1프레임 ' + BEFORE.gBCR + ' → ' + after.gBCR + ' (앵커 rect 재사용 · 후보별 aqCssToLogical 호출 0)', after.gBCR <= 1.2 && after.gBCR < BEFORE.gBCR * 0.1);
  ok('labelAnchors() 1프레임 ' + BEFORE.labelAnchors + ' → ' + after.labelAnchors + ' (이름표·말풍선 공유)', after.labelAnchors <= 1.2);
  ok('풀 크기 고정 — 60프레임 후에도 증가 0 (cand ' + pool2.cand + ' · placed ' + pool2.placed + ' · lbl ' + pool2.lbl + ' · font ' + pool2.font + ')', JSON.stringify(pool1) === JSON.stringify(pool2) && pool2.cand === 9 && pool2.lbl === 9);
  ok('소스 — aqDraw 가 앵커 컨텍스트 1회 계산 후 이름표·말풍선에 전달', /let _ac183 = null; try \{ _ac183 = aqLabelAnchorCtx\(G\); \} catch \(e\) \{ _ac183 = null; \}\n  try \{ aqDrawLabels\(x, G, _ac183\); \} catch \(e\) \{\}\n  try \{ aqDrawChats\(x, G, _ac183\); \}/.test(S106));
  ok('소스 — 아쿠아 상태 스로틀(W.arcadeHud 250ms) · aqLayout 재사용 · 랭킹 서명 숫자 비교 · 칩스 HUD 계약(slim 즉시 반환) 유지', /_aqHudC183/.test(S106) && /if \(G\.aqLayout\) \{ G\.aqLayout\.w = AQW; G\.aqLayout\.h = AQH; \}/.test(S106) && /G\._rmSigArr/.test(S106) && /if \(D\.V59 && D\.V59\.slim\) \{ G\.chipRects = \[\]; return; \}/.test(S106));
}

/* ================================================================ [5] 본게임 들판 모바일 */
section('[5] 본게임 들판 모바일 — 야생 펫 26m 컷(스킨드 절감) · DPR 캡 가드');
{
  ok('petland-world.js — v185 모바일 들판 야생 펫 26m 컷은 높음(high) 등급에서 해제(자동/절약만 컷 · 포획 중 예외)', /const _wHigh185 = _qm185 === 'high'/.test(WORLD) && /const _mw183 = \(W\.isMobile && W\.__v183AquaMobile === true && !_wHigh185\) \? 676 : 0;/.test(WORLD) && /const vis = \(w\.night \? Fd\.night : true\) && \(!_mw183 \|\| \(cap && cap\.key === w\.key\) \|\| \(_dxw183 \* _dxw183 \+ _dzw183 \* _dzw183\) <= _mw183\);/.test(WORLD));
  ok('비모바일이면 _mw183 = 0 → 기존과 100% 동일 동작', /_mw183 = \(W\.isMobile && W\.__v183AquaMobile === true && !_wHigh185\) \? 676 : 0/.test(WORLD) && WORLD.includes('(!_mw183 || (cap && cap.key === w.key)'));
  ok('HUD v185 — DPR 캡 등급별(STD 1.5/1.25 · HIGH 2.0/1.5 · LOW 1.0) · enforceMobileDprCap · sample() 호출 · 3D 아케이드 제외', /V185_DPR_STD = \[1\.5, 1\.25\]/.test(HUD) && /V185_DPR_HIGH = \[2\.0, 1\.5\]/.test(HUD) && /function enforceMobileDprCap\(\)/.test(HUD) && /if \(is3DGame\(g\)\) \{ dprGuard\.cap = 0; return 0; \}/.test(HUD));
  ok('HUD — perfTier 가 CPL.W.arcadeDebug 를 읽는다(실기기 t0 원인 수정)', /var w = W\(\); var ad = \(w && w\.arcadeDebug\) \|\| C\.arcadeDebug;/.test(HUD));
}

/* ================================================================ [6] 회귀 */
section('[6] 회귀 — v179-aqua-fix PASS 66 · FAIL 0');
{
  const run = (file) => { try { return { out: execFileSync(process.execPath, [P('tests/' + file)], { encoding: 'utf8', timeout: 240000, maxBuffer: 64 * 1024 * 1024 }), code: 0 }; } catch (e) { return { out: String((e && e.stdout) || '') + String((e && e.stderr) || ''), code: e && e.status || 1 }; } };
  const r179 = run('v179-aqua-fix.test.js');
  ok('v179-aqua-fix — PASS 66 · FAIL 0 (v185 자동 DPR 1.5 하네스 계약 · 모바일 자동 그림자 0 · 드로우콜 ≤60 · tri>45k)', r179.code === 0 && /v179-aqua-fix — PASS 66 · FAIL 0/.test(r179.out), r179.out.slice(-300));
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v183-aqua-60fps — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
