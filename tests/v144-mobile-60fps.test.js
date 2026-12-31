/* v144 병렬 6 — 모바일 60fps 최적화 (DPR 상한 · preserveDrawingBuffer · 그림자 스로틀 · FX 오버레이 DPR) 단위 테스트
   실행: node tests/v144-mobile-60fps.test.js   (브라우저 0 · Node vm 단독)
   검증:
     A. node --check — 이번 판에서 손댄 파일 전부 (petland-lowspec / petland-v96-fx / petland-world / petland-hero / petland-life / petland-v95 / game)
     B. 정적 게이트 — 상시 렌더러 preserveDrawingBuffer:true 0 · v144 스로틀 상수 · 모바일 PCFShadowMap · shadow mapSize 상한
        · v96-fx 오버레이 DPR 상한 · SAVE_KEY/SAVE_VERSION 불변 · 무접촉 파일 존재
     C. petland-lowspec 실동작 (Node vm, 가짜 렌더러):
        [v151 #66638 갱신] 모바일 high DPR 2.25 상한 · mid 1.75 상한 · 데스크톱 high 2.0·mid 1.75 · low/ultra 1.0 + 그림자 OFF 유지
        DRS 자동 하향(<25fps 5초) → 2.25→2.0 · 자동 상향(≥56fps 6초) → 2.25 복귀 (기존 로직 보존)
        모바일 그림자 스로틀 — 첫 프레임/씬 전환 즉시, 이후 100ms 주기(60fps 6프레임 중 1회), 데스크톱은 autoUpdate 유지
     D. petland-v96-fx 오버레이 캔버스 DPR — 모바일 1.5(585×1266) · 데스크톱 2.0 · 리사이즈 후에도 상한 유지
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
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const FILES = {
  lowspec: 'js/petland-lowspec.js',
  fx: 'js/petland-v96-fx.js',
  world: 'js/petland-world.js',
  hero: 'js/petland-hero.js',
  life: 'js/petland-life.js',
  v95: 'js/petland-v95.js',
  game: 'js/game.js'
};
const SRC = {};
for (const k of Object.keys(FILES)) SRC[k] = read(FILES[k]);

/* ================================================================ A) 문법 */
section('=== [A] node --check — v144 모바일 60fps 손댄 파일 ===');
{
  let okAll = true, msg = '';
  for (const f of Object.values(FILES)) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 7파일 통과', okAll, msg);
}

/* ================================================================ B) 정적 게이트 */
section('=== [B] 정적 게이트 — preserveDrawingBuffer · 모바일 그림자 · mapSize · 무접촉 ===');
{
  const noPdbTrue = (s) => s.indexOf('preserveDrawingBuffer: true') < 0;
  ok('petland-world 포트레이트 렌더러 preserveDrawingBuffer:false', noPdbTrue(SRC.world) && SRC.world.indexOf("_pr = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: false })") >= 0);
  ok('petland-hero 크리에이터 미리보기 preserveDrawingBuffer:false', noPdbTrue(SRC.hero) && SRC.hero.indexOf("preserveDrawingBuffer: false })") >= 0);
  ok('petland-life 썸네일 preserveDrawingBuffer:false', noPdbTrue(SRC.life) && SRC.life.indexOf("_tr = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: false })") >= 0);
  ok('petland-v95 장비 썸네일 preserveDrawingBuffer:false', noPdbTrue(SRC.v95) && SRC.v95.indexOf('preserveDrawingBuffer: false })') >= 0);
  ok('game.js 초상화 렌더러 preserveDrawingBuffer:false', noPdbTrue(SRC.game) && SRC.game.indexOf('_portRA = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false })') >= 0);
  ok('petland-world 메인 렌더러는 preserveDrawingBuffer 옵션 자체가 없음(기본 false)', /renderer = new THREE\.WebGLRenderer\(\{ canvas, antialias: !MOBILE_DEVICE, powerPreference: 'high-performance', stencil: false, depth: true \}\)/.test(SRC.world));
  ok('무접촉 파일 존재 (v106-games · v108-aqua3d · arcade · match3 · v96-games-b · arcade-park)', ['js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'js/petland-arcade.js', 'js/petland-match3.js', 'js/petland-v96-games-b.js', 'js/petland-arcade-park.js'].every(f => fs.existsSync(P(f))));

  ok('petland-world: 모바일 기본 PCFShadowMap · 데스크톱 PCFSoftShadowMap', SRC.world.indexOf('renderer.shadowMap.type = MOBILE_DEVICE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;') >= 0);
  ok('game.js: 모바일은 PCFShadowMap 상한 (PCFSoft 는 데스크톱 High 전용)', SRC.game.indexOf("renderer.shadowMap.type = MOBILE_GFX ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;") >= 0 && SRC.game.indexOf("renderer.shadowMap.type = (q === 'high' && !MOBILE_GFX) ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;") >= 0);
  ok('game.js: 모바일 shadow mapSize 2048 → 1024 상한', SRC.game.indexOf("const ms = (q === 'low' || MOBILE_GFX) ? 1024 : 2048;") >= 0);
  const qp = SRC.world.match(/W\.QUALITY_PRESETS = \{([\s\S]*?)\};/);
  ok('QUALITY_PRESETS 존재 · high shadowSize 1024 이하', !!qp && /high:\s*\{\s*dpr:\s*1\.5,\s*shadow:\s*true,\s*shadowSize:\s*1024/.test(qp[1]));
  ok('lowspec: v151 모바일 DPR 상수 (2.25 / 2.0 / 1.75) — #66638 화질 복구', SRC.lowspec.indexOf('var DPR_MAX_HIGH_MOBILE = 2.25;') >= 0 && SRC.lowspec.indexOf('var DPR_MAX_HIGH_DESKTOP = 2.0;') >= 0 && SRC.lowspec.indexOf('var DPR_MAX_MID = 1.75;') >= 0);
  ok('lowspec: DPR 사다리 8단계 보존 [0.85 … 2.5]', SRC.lowspec.indexOf('var DPR_STEPS = [0.85, 0.90, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5];') >= 0);
  ok('lowspec: 그림자 스로틀 상수 (100ms) · shadowThrottle 배선', SRC.lowspec.indexOf('var SHADOW_THROTTLE = { enabled: true, mobileMs: 100 };') >= 0 && SRC.lowspec.indexOf('shadowThrottle(r, scene, now);') >= 0);
  ok('v96-fx: 모바일 오버레이 DPR 상한 1.5 상수 · Math.min(overlayDprCap(), devicePixelRatio)', SRC.fx.indexOf('const DPR_CAP_MOBILE = 1.5, DPR_CAP_DESKTOP = 2;') >= 0 && SRC.fx.indexOf('dpr = Math.min(overlayDprCap(), window.devicePixelRatio || 1);') >= 0);
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save / 37)', read('js/petland-v143-story.js').indexOf("SAVE_KEY = 'cube-pet-land-v37-save'") >= 0 && read('js/petland-v143-story.js').indexOf('SAVE_VERSION = 37') >= 0);
}

/* ================================================================ C) lowspec VM 하네스 */
function makeLowspecEnv(opts) {
  opts = opts || {};
  const state = { now: 0 };
  const sm = { enabled: true, autoUpdate: true, needsUpdate: false, type: 1 };
  const renders = [];
  const renderer = {
    _pr: 1, shadowMap: sm,
    capabilities: { getMaxAnisotropy: () => 4 },
    getContext() { return { RENDERER: 0x1F01, getExtension() { return null; }, getParameter(p) { return p === 0x1F01 ? (opts.gpu || 'Adreno (TM) 730') : ''; } }; },
    setPixelRatio(v) { renderer._pr = v; },
    getPixelRatio() { return renderer._pr; },
    render(scene, cam) { renders.push({ auto: sm.autoUpdate, needs: sm.needsUpdate, t: state.now }); sm.needsUpdate = false; }
  };
  const presets = {
    low: { dpr: 1.0, shadow: false, shadowSize: 512, particle: 0.5 },
    mid: { dpr: 1.25, shadow: true, shadowSize: 512, particle: 0.8 },
    high: { dpr: 1.5, shadow: true, shadowSize: 1024, particle: 1.0 }
  };
  const W = {
    renderer, QUALITY_PRESETS: presets, shadowSize: 512, particleScale: 0.8, isMobile: !!opts.mobile,
    quality: 'mid', qualityMode: 'auto', _autoTier: 'mid',
    setQuality(q) {
      const mode = (q === 'low' || q === 'mid' || q === 'high' || q === 'auto') ? q : 'auto';
      W.qualityMode = mode;
      const tier = mode === 'auto' ? (W._autoTier || 'mid') : mode;
      const p = presets[tier] || presets.mid;
      W.quality = tier; W.shadowSize = p.shadowSize; W.particleScale = p.particle;
      if (renderer.shadowMap.enabled !== p.shadow) { renderer.shadowMap.enabled = p.shadow; W._shadowDirty = true; }
      return { mode, tier, pr: renderer.getPixelRatio() };
    }
  };
  const listeners = {};
  const sandbox = {
    console: { log() { }, warn() { }, error(...a) { } },
    performance: { now: () => state.now },
    devicePixelRatio: opts.dpr != null ? opts.dpr : (opts.mobile ? 2.625 : 1),
    innerWidth: opts.mobile ? 390 : 1440,
    matchMedia(q) { return { matches: /pointer:\s*coarse/.test(q) ? !!opts.mobile : false }; },
    navigator: {
      userAgent: opts.mobile ? 'Mozilla/5.0 (Linux; Android 13; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36' : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36',
      platform: opts.mobile ? 'Linux armv8l' : 'Win32',
      maxTouchPoints: opts.mobile ? 5 : 0,
      hardwareConcurrency: opts.cores != null ? opts.cores : 8,
      deviceMemory: opts.mem != null ? opts.mem : 8
    },
    document: {
      hidden: false, addEventListener(t, fn) { listeners[t] = fn; },
      documentElement: { setAttribute() { } }
    },
    addEventListener() { }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = { W };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(read('js/petland-lowspec.js'), ctx, { filename: 'js/petland-lowspec.js' });
  const API = sandbox.CPL_LOWSPEC;
  const frame = (dt, scene) => { state.now += dt; renderer.render(scene || sandbox.__sceneA || (sandbox.__sceneA = {}), null); };
  const frames = (n, dt, scene) => { for (let i = 0; i < n; i++) frame(dt, scene); };
  return { sandbox, W, renderer, sm, renders, state, API, I: API && API._internals, frame, frames };
}

section('=== [C] petland-lowspec — 모바일/데스크톱 DPR 상한 · DRS 보존 · 그림자 스로틀 ===');
{
  /* ---- 모바일 high ---- */
  const mob = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  ok('모바일: lowspec 로드·ready', !!mob.API && mob.API.ready === true, mob.API && mob.API.version);
  const st = mob.API.status();
  ok('모바일 high 자동 감지 (Adreno 730·8코어·8GB)', st.tier === 'high' && st.mobile === true, { tier: st.tier, reason: st.reason });
  ok('모바일 high DPR 2.25 상한 (raw 2.625 → 2.25 · v151 #66638)', st.dpr === 2.25 && st.maxDpr === 2.25 && mob.renderer.getPixelRatio() === 2.25 && st.dprMaxHigh === 2.25, { dpr: st.dpr, maxDpr: st.maxDpr, pr: mob.renderer.getPixelRatio() });
  ok('모바일 high: 그림자 ON 유지 · PCFShadowMap(타입 1) 유지', st.shadowOn === true && mob.sm.type === 1);

  /* ---- 모바일 mid ---- */
  const mres = mob.W.setQuality('mid');
  const stMid = mob.API.status();
  ok('모바일 mid DPR 1.75 상한 (,,medium 별칭 동일 · v151 #66638)', mres.tier === 'mid' && stMid.dpr === 1.75 && stMid.maxDpr === 1.75 && stMid.dprMaxMid === 1.75, { dpr: stMid.dpr, maxDpr: stMid.maxDpr });
  ok('모바일 mid: shadowSize 512 · DRS 정지(수동 고정)', mob.W.shadowSize === 512 && stMid.drsActive === false && stMid.shadowOn === true);
  const mres2 = mob.W.setQuality('medium');
  ok('medium 별칭 → mid (호환 유지)', mres2.tier === 'mid' && mres2.mode === 'mid');

  /* ---- 모바일 low ---- */
  const low = mob.W.setQuality('low');
  const stLow = mob.API.status();
  ok('모바일 low: DPR 1.0 하한 · 그림자 OFF 강제', low.tier === 'low' && stLow.dpr === 1.0 && stLow.shadowOn === false && mob.sm.enabled === false, { dpr: stLow.dpr, shadowOn: stLow.shadowOn });

  /* ---- 저사양 GPU → ultra ---- */
  const weak = makeLowspecEnv({ mobile: true, dpr: 2.625, gpu: 'Adreno (TM) 308' });
  const stU = weak.API.status();
  ok('저사양 GPU(Adreno 308) → ultra: DPR 1.0 · 그림자 OFF · 파티클 0.4', stU.tier === 'ultra' && stU.dpr === 1.0 && stU.shadowOn === false && stU.particleScale === 0.4, { tier: stU.tier, dpr: stU.dpr });

  /* ---- 데스크톱 high / mid ---- */
  const dsk = makeLowspecEnv({ mobile: false, dpr: 3 });
  const stD = dsk.API.status();
  ok('데스크톱 high: DPR 2.0 상한 (2.5 → 2.0, raw 3)', stD.tier === 'high' && stD.dpr === 2.0 && stD.maxDpr === 2.0 && stD.dprMaxHigh === 2.0 && dsk.renderer.getPixelRatio() === 2.0, { dpr: stD.dpr, maxDpr: stD.maxDpr });
  dsk.W.setQuality('mid');
  ok('데스크톱 mid: DPR 1.75 상한 (v151 #66638)', dsk.API.status().dpr === 1.75 && dsk.renderer.getPixelRatio() === 1.75);
  dsk.W.setQuality('high');
  ok('데스크톱 high 복귀: DPR 2.0', dsk.renderer.getPixelRatio() === 2.0);

  /* ---- DRS 보존: 자동 하향 → 자동 상향 ---- */
  const drs = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  drs.W.setQuality('auto');
  ok('DRS auto 시작: 2.25 · drsActive (v151 #66638)', drs.API.status().dpr === 2.25 && drs.API.status().drsActive === true);
  drs.frames(Math.round(4500 / 50), 50);           /* 20fps × 4.5초 — 아직 5초 미만 → 하향 없음 */
  ok('DRS: <25fps 4.5초만으로는 하향 없음 (2.25 유지)', drs.renderer.getPixelRatio() === 2.25 && drs.API.status().drsChanges === 0, drs.API.status().lastDrsReason);
  drs.frames(Math.round(2000 / 50), 50);           /* 누적 6.5초 <25fps → 1단계 하향 */
  const stDown = drs.API.status();
  ok('DRS: <25fps 5초 연속 → 2.25→2.0 1단계 하향', drs.renderer.getPixelRatio() === 2.0 && stDown.drsChanges === 1 && stDown.dpr === 2.0, { pr: drs.renderer.getPixelRatio(), drsChanges: stDown.drsChanges, why: stDown.lastDrsReason });
  drs.frames(Math.round(9000 / 17), 17);           /* 60fps 9초 — ≥56fps 6초 + 쿨다운 4초 → 1단계 상향 */
  const stUp = drs.API.status();
  ok('DRS: ≥56fps 6초 지속 → 2.25 복귀 (상한 = 모바일 2.25)', drs.renderer.getPixelRatio() === 2.25 && stUp.drsChanges === 2 && stUp.maxDpr === 2.25, { pr: drs.renderer.getPixelRatio(), drsChanges: stUp.drsChanges, why: stUp.lastDrsReason });

  /* ---- 그림자 스로틀 (모바일) ---- */
  const sh = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  sh.W.setQuality('high');
  sh.sm.enabled = true; sh.sm.autoUpdate = true; sh.sm.needsUpdate = false;
  sh.renders.length = 0;
  const A = {}, B = {};
  sh.frame(16.7, A);                                /* 첫 프레임: 씬 진입 → 즉시 갱신 */
  ok('그림자 스로틀: 첫 프레임 autoUpdate false + needsUpdate true', sh.renders[0].auto === false && sh.renders[0].needs === true && sh.API.status().shadowThrottle.applied === true, sh.renders[0]);
  const r0 = sh.renders.length; sh.frames(5, 16.7, A);  /* 83.5ms — 아직 100ms 미만 */
  ok('그림자 스로틀: 60fps 다음 5프레임(83.5ms)은 shadow pass 생략', sh.renders.slice(r0).every(x => x.needs === false) && sh.API.status().shadowThrottle.skipped === 5, sh.API.status().shadowThrottle);
  const r1 = sh.renders.length; sh.frame(16.7, A);  /* 누적 100.2ms → 갱신 */
  ok('그림자 스로틀: 100ms 경과 프레임에서 needsUpdate true', sh.renders[r1].needs === true && sh.API.status().shadowThrottle.updates === 2, sh.API.status().shadowThrottle);
  const r2 = sh.renders.length; sh.frame(16.7, B);  /* 씬 전환 → 즉시 */
  ok('그림자 스로틀: 씬 전환 첫 프레임 즉시 갱신', sh.renders[r2].needs === true);
  const r3 = sh.renders.length; sh.frame(16.7, B);
  ok('그림자 스로틀: 같은 씬 다음 프레임은 생략', sh.renders[r3].needs === false);
  /* 60fps 1초(60프레임) 동안 갱신 횟수 ≈ 10회 (매 프레임 60회 대비 −83%) */
  const u0 = sh.API.status().shadowThrottle.updates; const r4 = sh.renders.length;
  sh.frames(60, 16.7, B);
  const upd = sh.API.status().shadowThrottle.updates - u0;
  const needsCount = sh.renders.slice(r4).filter(x => x.needs).length;
  ok('그림자 스로틀: 60프레임(1초) 중 갱신 10~11회만 (매 프레임 60회 → 약 1/6)', upd >= 9 && upd <= 11 && needsCount === upd, { upd, needsCount });

  /* ---- 데스크톱은 스로틀 없음 ---- */
  const shD = makeLowspecEnv({ mobile: false, dpr: 2 });
  shD.W.setQuality('high');
  shD.sm.enabled = true; shD.sm.autoUpdate = true; shD.sm.needsUpdate = false;
  shD.renders.length = 0;
  shD.frames(5, 16.7, {});
  ok('데스크톱: shadowMap.autoUpdate true 유지 (매 프레임 그림자)', shD.sm.autoUpdate === true && shD.renders.every(x => x.auto === true) && shD.API.status().shadowThrottle.applied === false);
}

/* ================================================================ D) v96-fx 오버레이 DPR */
function loadFx96(env) {
  env = env || {};
  const canvases = [];
  const ctx2d = { setTransform() { }, clearRect() { }, save() { }, restore() { }, translate() { }, rotate() { }, scale() { }, measureText() { return { width: 10 }; }, drawImage() { }, fillRect() { }, beginPath() { }, arc() { }, fill() { }, stroke() { }, strokeText() { }, fillText() { } };
  const resizeListeners = [];
  const sandbox = {
    console: { log() { }, warn() { }, error() { } },
    performance: { now: () => 0 },
    innerWidth: env.mobile ? 390 : 1440, innerHeight: env.mobile ? 844 : 900,
    devicePixelRatio: env.dpr != null ? env.dpr : (env.mobile ? 2.625 : 2),
    matchMedia(q) { return { matches: /pointer:\s*coarse/.test(q) ? !!env.mobile : false }; },
    setTimeout() { return 0; }, clearTimeout() { },
    requestAnimationFrame() { return 1; }, cancelAnimationFrame() { },
    addEventListener(t, fn) { if (t === 'resize') resizeListeners.push(fn); },
    Image: function () { this.complete = false; this.naturalWidth = 0; },
    document: {
      readyState: 'complete',
      addEventListener() { },
      createElement(tag) { return { tagName: String(tag).toUpperCase(), id: '', className: '', width: 0, height: 0, style: {}, setAttribute() { }, getContext() { return ctx2d; } }; },
      body: { appendChild(c) { canvases.push(c); }, contains(c) { return canvases.indexOf(c) >= 0; } },
      getElementById(id) { return canvases.find(c => c.id === id) || null; },
      querySelector() { return null; }
    },
    navigator: {}
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = { W: { isMobile: !!env.mobile, particleScale: 1 }, UI: {}, V96: { api: {}, sfx() { }, haptic() { }, end() { return {}; }, gachaPull() { return {}; } } };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(read('js/petland-v96-fx.js'), ctx, { filename: 'js/petland-v96-fx.js' });
  return { sandbox, canvases, resizeListeners, FX: sandbox.FX };
}

section('=== [D] petland-v96-fx — 2D 오버레이 캔버스 DPR 상한 ===');
{
  const mob = loadFx96({ mobile: true, dpr: 2.625 });
  ok('FX.boom → #fxBoomLayer 캔버스 생성', !!mob.FX && typeof mob.FX.boom === 'function');
  mob.FX.boom({ x: 100, y: 100, sound: false, haptic: false, shake: false });
  const c = mob.sandbox.document.getElementById('fxBoomLayer');
  ok('모바일(DPR 2.625, 390×844): 오버레이 DPR 1.5 상한', mob.FX._overlayDprCap() === 1.5 && mob.FX._overlayDpr() === 1.5, { cap: mob.FX._overlayDprCap(), dpr: mob.FX._overlayDpr() });
  ok('모바일 오버레이 캔버스 585×1266 (2.0 이면 780×1688 — 픽셀 43.8% 절감)', !!c && c.width === 585 && c.height === 1266, c && [c.width, c.height]);
  mob.sandbox.innerWidth = 844; mob.sandbox.innerHeight = 390;
  mob.resizeListeners.forEach(fn => fn());
  ok('리사이즈(가로 844×390) 후에도 DPR 1.5 유지 → 1266×585', c.width === 1266 && c.height === 585, [c.width, c.height]);

  const dsk = loadFx96({ mobile: false, dpr: 2 });
  dsk.FX.boom({ x: 100, y: 100, sound: false, haptic: false, shake: false });
  const c2 = dsk.sandbox.document.getElementById('fxBoomLayer');
  ok('데스크톱(DPR 2, 1440×900): 오버레이 DPR 2.0 유지 → 2880×1800', dsk.FX._overlayDpr() === 2 && !!c2 && c2.width === 2880 && c2.height === 1800, c2 && [c2.width, c2.height]);

  const dpr1 = loadFx96({ mobile: true, dpr: 1 });
  dpr1.FX.boom({ x: 10, y: 10, sound: false, haptic: false, shake: false });
  ok('저해상 기기(DPR 1)는 그대로 1.0 (끌어올리지 않음)', dpr1.FX._overlayDpr() === 1 && dpr1.sandbox.document.getElementById('fxBoomLayer').width === 390);
}

console.log('\nv144 mobile 60fps test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS.join(' | ')); process.exit(1); }
