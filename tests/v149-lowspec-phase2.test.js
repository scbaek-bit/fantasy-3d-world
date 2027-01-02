/* v149 병렬 2 — 저사양 폰 최적화 2단계 (동적 DPR 하한·회복 히스테리시스 · 그림자 스로틀/해상도 · 파티클·FX 50% 캡 · 백그라운드 rAF 스킵) 단위 테스트
   실행: node tests/v149-lowspec-phase2.test.js   (브라우저/Chromium 0 · Node vm + jsdom + lib/three.min.js)
   검증:
     [A] node --check (수정 8파일) · SAVE_KEY/SAVE_VERSION 불변 · 무접촉 파일 존재
     [B] petland-lowspec.js (Node vm 가짜 렌더러):
         DRS 상향 회복 히스테리시스 — 상향 직후 12초 내 재하향(flap) 시 회복 요구 6s→12s→18s→24s · 7초 만에 다시 안 올라감
         DRS 비상 하한 — 1.75 → 1.5 → 1.25 → 1.0 → 0.90 → 0.85 아래로 안 내려감
         지속 저FPS(lowFps) 히스테리시스 — 데스크톱 high 20fps → lowFps ON · 그림자 4Hz(250ms) · shadowSize 1024→512 · 60fps 회복 시 원복(autoUpdate true·1024)
         low/ultra 수동 등급 — DPR 1.0 · 그림자 OFF 강제 · 모바일 PCFSoft(2) 덮어쓰기 차단(PCF 1) · W.fxPoolScale 0.5
         백그라운드(document.hidden) — 원본 render 호출 0
     [C] petland-v96-fx.js — 오버레이 파티클·텍스트 풀 상한 (low 50% 캡: 240/24 → 120/12) · boom 생성량 ≤ 50% · 플래시/스파크 최소치 유지 · hidden rAF 정지·복귀
     [D] petland-v143-vfx.js — 저사양 동시 상한 50% (리본 4→2 · 임팩트 8→4 · 스파크 16→8 · 마커 6→3) · 생성량 50%
     [E] petland-v144-true3d-vfx.js — 저사양 동시 상한 50% (충격파 6→3 · 낙뢰 8→4 · 파편 72→36 · 궁극기 2→1) · 파편/아크 생성량 50%
     [F] petland-sakuga-vfx.js — 저사양 동시 상한 30→15 · hidden 시 step 정지
     [G] petland-world.js — createFX 풀 110→55 · 생성량 50% (광장·던전 공용) · tickShadow 주기 0.11→0.25s · petland-arcade svAdaptQuality 하향 직후 1.6초 상향 잠금 + 절대 하한 0.7
     [H] 백그라운드/일시정지 rAF 가드 — petland.js(hidden·모달·오락실 일시정지) · game.js(hidden) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

/* ================================================================ [A] 정적 게이트 */
section('=== [A] node --check · SAVE_KEY/VERSION 불변 · 파일 존재 ===');
const EDITED = ['js/petland-lowspec.js', 'js/petland-v96-fx.js', 'js/petland-v143-vfx.js', 'js/petland-v144-true3d-vfx.js', 'js/petland-sakuga-vfx.js', 'js/petland-world.js', 'js/petland-arcade.js', 'js/game.js'];
{
  let okAll = true, msg = '';
  for (const f of EDITED) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 8파일 통과', okAll, msg);
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save / 37)', read('js/petland-v143-story.js').indexOf("SAVE_KEY = 'cube-pet-land-v37-save'") >= 0 && read('js/petland-v143-story.js').indexOf('SAVE_VERSION = 37') >= 0);
  ok('무접촉 파일 존재 (v108-aqua3d · v147 테스트)', ['js/petland-v108-aqua3d.js', 'tests/v147-aqua-rush-polish.test.js'].every(f => fs.existsSync(P(f))));
  const LS = read('js/petland-lowspec.js');
  ok('lowspec v149 상수 — SHADOW_LOW_MS 250 · SHADOW_LOW_SIZE 512 · flapWindowMs 12000 · lowFpsTh 42', LS.indexOf('var SHADOW_LOW_MS = 250;') >= 0 && LS.indexOf('var SHADOW_LOW_SIZE = 512;') >= 0 && LS.indexOf('flapWindowMs: 12000') >= 0 && LS.indexOf('lowFpsTh: 42') >= 0);
  ok('lowspec v144 문자열 계약 보존 (SHADOW_THROTTLE · DPR_STEPS · 모바일 상한 상수)', LS.indexOf('var SHADOW_THROTTLE = { enabled: true, mobileMs: 100 };') >= 0 && LS.indexOf('var DPR_STEPS = [0.85, 0.90, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5];') >= 0 && LS.indexOf('var DPR_MAX_HIGH_MOBILE = 2.25;') >= 0); /* v151 #66638: 1.75 → 2.25 */
  const ARC = read('js/petland-arcade.js');
  ok('arcade — SV_LOW_DPR_FLOOR 0.45 유지 · SV_SAFE_MIN_DPR 1.15 (v160 #68173) · 하향 잠금 1600ms', ARC.indexOf('const SV_LOW_DPR_FLOOR = 0.45;') >= 0 && ARC.indexOf('const SV_SAFE_MIN_DPR = 1.15;') >= 0 && ARC.indexOf('downAge < 1600 ? 1600 : 600') >= 0);
}

/* ================================================================ lowspec VM 하네스 */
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
    applyShadowSize() { W._shadowSizeApplied = (W._shadowSizeApplied || 0) + 1; },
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
  const documentObj = {
    hidden: false, addEventListener(t, fn) { listeners[t] = fn; },
    documentElement: { setAttribute() { } }
  };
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
    document: documentObj,
    addEventListener() { }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = { W };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(read('js/petland-lowspec.js'), ctx, { filename: 'js/petland-lowspec.js' });
  const API = sandbox.CPL_LOWSPEC;
  const frame = (dt, scene) => { state.now += dt; renderer.render(scene || sandbox.__sceneA || (sandbox.__sceneA = {}), null); };
  const frames = (n, dt, scene) => { for (let i = 0; i < n; i++) frame(dt, scene); };
  return { sandbox, W, renderer, sm, renders, state, API, I: API && API._internals, frame, frames, documentObj };
}

section('=== [B] petland-lowspec — DRS 회복 히스테리시스 · 비상 하한 · 저FPS 그림자 · low/ultra 가드 · hidden 스킵 ===');
{
  /* ---- 1) 회복 히스테리시스(flap 방지) ---- */
  const drs = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  drs.W.setQuality('auto');
  ok('auto 시작 — 모바일 high DPR 2.25 (v151 #66638)', drs.renderer.getPixelRatio() === 2.25 && drs.API.status().drsActive === true);
  drs.frames(Math.round(7000 / 50), 50);           /* 20fps 7초 → <25fps 5초 연속 → 2.25→2.0 */
  ok('1차 하향 — 20fps 7초 후 2.0 · drsChanges 1 · flapCount 0', drs.renderer.getPixelRatio() === 2.0 && drs.API.status().drsChanges === 1 && drs.API.status().flapCount === 0, drs.API.status().lastDrsReason);
  drs.frames(Math.round(8000 / 17), 17);           /* 60fps 8초 → 약 7초 시점에 6초 지속 + 쿨다운 → 1.75 복귀(첫 회복은 6초) */
  ok('첫 회복 — 60fps 8초 후 2.25 복귀 · drsChanges 2 · recoverHoldMs 6000', drs.renderer.getPixelRatio() === 2.25 && drs.API.status().drsChanges === 2 && drs.API.status().recoverHoldMs === 6000, drs.API.status().lastDrsReason);
  drs.frames(Math.round(7000 / 50), 50);           /* 상향 후 7초(< flapWindow 12초) 만에 다시 20fps → 하향 + flapCount 1 */
  const stF = drs.API.status();
  ok('떨림 감지 — 상향 12초 내 재하향 → 2.0 · flapCount 1 · 회복 요구 12초로 연장', drs.renderer.getPixelRatio() === 2.0 && stF.drsChanges === 3 && stF.flapCount === 1 && stF.recoverHoldMs === 12000, { pr: drs.renderer.getPixelRatio(), flap: stF.flapCount, hold: stF.recoverHoldMs });
  drs.frames(Math.round(7000 / 17), 17);           /* 60fps 7초 — 종전(6초)이라면 올라갔을 시간이지만 안 올라감 */
  ok('연장된 회복 — 60fps 7초로는 상향 안 함(2.0 유지 · drsChanges 3)', drs.renderer.getPixelRatio() === 2.0 && drs.API.status().drsChanges === 3, drs.API.status().lastDrsReason);
  drs.frames(Math.round(8000 / 17), 17);           /* 누적 15초 → 12초 지속 + 쿨다운 → 상향 */
  ok('12초 지속 후 회복 — 2.25 복귀 · drsChanges 4', drs.renderer.getPixelRatio() === 2.25 && drs.API.status().drsChanges === 4, drs.API.status().lastDrsReason);

  /* ---- 2) DRS 비상 하한 0.85 ---- */
  const deep = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  deep.W.setQuality('auto');
  const seenPr = [];
  for (let k = 0; k < 10; k++) { deep.frames(Math.round(7000 / 50), 50); seenPr.push(deep.renderer.getPixelRatio()); }
  const stDeep = deep.API.status();
  ok('비상 하향 — 2.25→2.0→1.75→1.5→1.25→1.0→0.90→0.85 아래로 안 내려감', stDeep.dprStep === 0.85 && stDeep.dprIndex === 0 && seenPr.every(v => v >= 0.85 - 1e-9) && seenPr.indexOf(0.85) >= 0 && stDeep.degraded === true, seenPr);
  deep.frames(Math.round(7000 / 50), 50);
  ok('하한 고정 — 더 느려도 0.85 유지', deep.renderer.getPixelRatio() === 0.85);

  /* ---- 3) 지속 저FPS(데스크톱 high) — 그림자 4Hz · 해상도 512 · 회복 시 원복 ---- */
  const dsk = makeLowspecEnv({ mobile: false, dpr: 2 });
  dsk.W.setQuality('high');
  dsk.sm.enabled = true; dsk.sm.autoUpdate = true; dsk.sm.needsUpdate = false;
  dsk.renders.length = 0;
  dsk.frames(90, 16.7, {});
  ok('데스크톱 high 정상 60fps — lowFps false · autoUpdate true(매 프레임) · shadowSize 1024', dsk.API.status().lowFps === false && dsk.sm.autoUpdate === true && dsk.renders.every(x => x.auto === true) && dsk.W.shadowSize === 1024, { lowFps: dsk.API.status().lowFps, sz: dsk.W.shadowSize });
  let guard = 0;
  while (!dsk.API.status().lowFps && guard++ < 200) dsk.frame(50, {});
  dsk.frame(50, {});   /* lowFps 전환 다음 프레임 — shadowThrottle 이 250ms 간격 반영 */
  const stL = dsk.API.status();
  ok('지속 저FPS(20fps) — lowFps ON · shadowMap.autoUpdate false(스로틀) · 간격 250ms · shadowSize 1024→512', stL.lowFps === true && dsk.sm.autoUpdate === false && stL.shadowThrottle.applied === true && stL.shadowThrottle.intervalMs === 250 && dsk.W.shadowSize === 512 && stL.shadowResCap === 512, { lowFps: stL.lowFps, iv: stL.shadowThrottle.intervalMs, sz: dsk.W.shadowSize });
  const u0 = stL.shadowThrottle.updates; const r0 = dsk.renders.length;
  dsk.frames(20, 50, {});   /* 1초(20프레임) — 250ms 주기면 4회만 갱신 */
  const upd = dsk.API.status().shadowThrottle.updates - u0;
  const needsN = dsk.renders.slice(r0).filter(x => x.needs).length;
  ok('저사양 그림자 갱신 4Hz — 1초 20프레임 중 4회(±1)만 shadow pass · 나머지 스킵', upd >= 3 && upd <= 5 && needsN === upd, { upd, needsN });
  dsk.frames(Math.round(6000 / 17), 17, {});   /* 60fps 6초 → 4초 지속 후 lowFps OFF */
  const stR = dsk.API.status();
  ok('회복 — 60fps 4초 지속 후 lowFps OFF · autoUpdate true 복귀 · shadowSize 1024 원복', stR.lowFps === false && dsk.sm.autoUpdate === true && dsk.W.shadowSize === 1024 && stR.shadowResCap === 0, { lowFps: stR.lowFps, sz: dsk.W.shadowSize });
  ok('회복 후 마지막 렌더 autoUpdate true', dsk.renders[dsk.renders.length - 1].auto === true);

  /* ---- 4) low / ultra 수동 등급 — 그림자 OFF · PCFSoft 차단 · fxPoolScale 0.5 ---- */
  const mob = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  mob.W.setQuality('low');
  const stLow = mob.API.status();
  ok('모바일 low — DPR 1.0 · 그림자 OFF · fxPoolScale 0.5', stLow.tier === 'low' && stLow.dpr === 1.0 && stLow.shadowOn === false && mob.sm.enabled === false && stLow.fxPoolScale === 0.5 && mob.W.fxPoolScale === 0.5, { dpr: stLow.dpr, fx: stLow.fxPoolScale });
  mob.sm.enabled = true; mob.sm.type = 2; mob.renders.length = 0;   /* 아쿠아3D 등 외부 코드가 그림자·PCFSoft 를 다시 켠 상황 */
  mob.frame(16.7, {});
  ok('가드 — 외부가 켠 그림자 즉시 차단 · 모바일 PCFSoft(2)→PCF(1) 복구', mob.sm.enabled === false && mob.sm.type === 1);
  const weak = makeLowspecEnv({ mobile: true, dpr: 2.625, gpu: 'Adreno (TM) 308' });
  const stU = weak.API.status();
  ok('저사양 GPU → ultra — DPR 1.0 · 그림자 OFF · shadowSize 256 · fxPoolScale 0.5 · particle 0.4', stU.tier === 'ultra' && stU.dpr === 1.0 && stU.shadowOn === false && weak.W.shadowSize === 256 && stU.fxPoolScale === 0.5 && stU.particleScale === 0.4, { tier: stU.tier, sz: weak.W.shadowSize, fx: stU.fxPoolScale, ps: stU.particleScale, dpr: stU.dpr, shadowOn: stU.shadowOn });

  /* ---- 5) 백그라운드 스킵 ---- */
  const bg = makeLowspecEnv({ mobile: true, dpr: 2.625 });
  bg.W.setQuality('high');
  const before = bg.renders.length;
  bg.documentObj.hidden = true;
  bg.frame(16.7, {});
  ok('document.hidden — 원본 renderer.render 호출 0 · bgSkipped 증가', bg.renders.length === before && bg.API.status().bgSkipped >= 1, { renders: bg.renders.length, bgSkipped: bg.API.status().bgSkipped });
  bg.documentObj.hidden = false;
  bg.frame(16.7, {});
  ok('복귀 후 정상 렌더 재개', bg.renders.length === before + 1);
}

/* ================================================================ [C] v96-fx 오버레이 캡 */
function loadFx96(env) {
  env = env || {};
  const canvases = [];
  const ops = { drawImage: 0, fillRect: 0, clearRect: 0 };
  const ctx2d = {
    setTransform() { }, clearRect() { ops.clearRect++; }, save() { }, restore() { }, translate() { }, rotate() { }, scale() { },
    measureText() { return { width: 10 }; }, drawImage() { ops.drawImage++; }, fillRect() { ops.fillRect++; },
    beginPath() { }, arc() { }, fill() { }, stroke() { }, strokeText() { }, fillText() { }
  };
  const listeners = {};
  const rafQ = [];
  const doc = {
    hidden: false, readyState: 'complete',
    addEventListener(t, fn) { listeners[t] = fn; },
    createElement(tag) { return { tagName: String(tag).toUpperCase(), id: '', className: '', width: 0, height: 0, style: {}, setAttribute() { }, getContext() { return ctx2d; } }; },
    body: { appendChild(c) { canvases.push(c); }, contains(c) { return canvases.indexOf(c) >= 0; } },
    getElementById(id) { return canvases.find(c => c.id === id) || null; },
    querySelector() { return null; }
  };
  const sandbox = {
    console: { log() { }, warn() { }, error() { } },
    performance: { now: () => 0 },
    innerWidth: env.mobile ? 390 : 1440, innerHeight: env.mobile ? 844 : 900,
    devicePixelRatio: env.dpr != null ? env.dpr : (env.mobile ? 2.625 : 2),
    matchMedia(q) { return { matches: /pointer:\s*coarse/.test(q) ? !!env.mobile : false }; },
    setTimeout() { return 0; }, clearTimeout() { },
    requestAnimationFrame(cb) { rafQ.push(cb); return rafQ.length; }, cancelAnimationFrame() { },
    addEventListener(t, fn) { listeners[t] = fn; },
    Image: function () { this.complete = false; this.naturalWidth = 0; },
    document: doc,
    navigator: {}
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = { W: { isMobile: !!env.mobile, particleScale: env.ps != null ? env.ps : 1, quality: env.quality || 'high' }, UI: {}, V96: { api: {}, sfx() { }, haptic() { }, end() { return {}; }, gachaPull() { return {}; } } };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(read('js/petland-v96-fx.js'), ctx, { filename: 'js/petland-v96-fx.js' });
  return { sandbox, doc, listeners, rafQ, ops, FX: sandbox.FX, W: sandbox.CPL.W };
}

section('=== [C] petland-v96-fx — 오버레이 파티클·텍스트 풀 50% 캡 · hidden rAF 정지 ===');
{
  const hi = loadFx96({ quality: 'high', ps: 1 });
  const capHi = hi.FX._caps();
  ok('고사양 상한 — 파티클 풀 240 · 텍스트 풀 24 · low false', capHi.low === false && capHi.parts === 240 && capHi.texts === 24);
  hi.FX.boom({ x: 100, y: 100, intensity: 1.0, color: '#FFC83D', sound: false, haptic: false, shake: false });
  const nHigh = hi.FX.parts.length;
  const flashHi = hi.FX.parts.filter(p => p.flash).length;
  ok('고사양 boom(1.0) — 파티클 42개(플래시 1 + 스파크 11 + 메인 22 + 색종이 8)', nHigh === 42 && flashHi === 1, { nHigh, flashHi });

  const lo = loadFx96({ quality: 'low', ps: 1 });
  const capLo = lo.FX._caps();
  ok('저사양 상한 — 파티클 풀 120 · 텍스트 풀 12 · low true (50% 캡)', capLo.low === true && capLo.parts === 120 && capLo.texts === 12);
  lo.FX.boom({ x: 100, y: 100, intensity: 1.0, color: '#FFC83D', sound: false, haptic: false, shake: false });
  const nLow = lo.FX.parts.length;
  ok('저사양 boom(1.0) — 생성량 ≤ 50% (20 ≤ 21) · 플래시 1 · 스파크 ≥ 3 · 색종이 ≥ 1 (타격감 유지)', nLow <= nHigh * 0.5 && lo.FX.parts.filter(p => p.flash).length === 1 && lo.FX.parts.filter(p => p.sprite === 'spark_01' || p.sprite === 'spark_02').length >= 3 && lo.FX.parts.some(p => p.kind === 'confetti'), { nHigh, nLow });

  /* 풀 상한 — 폭발을 연속으로 터뜨려도 120/12 를 넘지 않는다 */
  for (let i = 0; i < 40; i++) lo.FX.boom({ x: 50 + i, y: 60, intensity: 1.4, text: 'HIT' + i, sound: false, haptic: false, shake: false });
  ok('저사양 폭발 40연발 — 파티클 풀 120 · 텍스트 풀 12 상한 유지', lo.FX.parts.length <= 120 && lo.FX.texts.length <= 12, { parts: lo.FX.parts.length, texts: lo.FX.texts.length });
  const hi2 = loadFx96({ quality: 'high', ps: 1 });
  for (let i = 0; i < 40; i++) hi2.FX.boom({ x: 50 + i, y: 60, intensity: 1.4, text: 'HIT' + i, sound: false, haptic: false, shake: false });
  ok('고사양 폭발 40연발 — 파티클 풀 240 · 텍스트 풀 24 상한 유지 (저사양의 정확히 2배)', hi2.FX.parts.length <= 240 && hi2.FX.parts.length > 120 && hi2.FX.texts.length <= 24 && hi2.FX.texts.length > 12, { parts: hi2.FX.parts.length, texts: hi2.FX.texts.length });

  /* hidden rAF 정지·복귀 */
  const h = loadFx96({ quality: 'high', ps: 1 });
  h.FX.boom({ x: 10, y: 10, intensity: 1.0, sound: false, haptic: false, shake: false });
  ok('오버레이 루프 예약 — rAF 1건', h.rafQ.length === 1);
  const cb1 = h.rafQ.shift();
  h.doc.hidden = true;
  const dc0 = h.ops.drawImage + h.ops.fillRect + h.ops.clearRect;
  cb1(16);
  ok('hidden — 프레임 그리기 0 · 다음 rAF 예약 0(루프 정지)', (h.ops.drawImage + h.ops.fillRect + h.ops.clearRect) === dc0 && h.rafQ.length === 0, { rafQ: h.rafQ.length });
  h.doc.hidden = false;
  h.listeners.visibilitychange.forEach ? h.listeners.visibilitychange.forEach(fn => fn()) : h.listeners.visibilitychange();
  ok('복귀(visibilitychange) — 미완 파티클 있으면 루프 재개(rAF 1건)', h.rafQ.length === 1);
}

/* ================================================================ [D] v143 VFX 캡 */
function makeV143() {
  const win = { THREE: THREE, CPL: { W: {} } };
  const sandbox = { window: win, console, Math, Date, Float32Array, Object, Array, String, Number, isFinite, isNaN, performance };
  vm.createContext(sandbox);
  vm.runInContext(read('js/petland-v143-vfx.js'), sandbox, { filename: 'js/petland-v143-vfx.js' });
  return { D: win.CPL, W: win.CPL.W, V: win.CPL.V143VFX };
}
function fakeScene() {
  return {
    isScene: true, children: [],
    add(o) { if (o.parent && o.parent.remove) o.parent.remove(o); this.children.push(o); o.parent = this; return this; },
    remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); if (o) o.parent = null; return this; }
  };
}

section('=== [D] petland-v143-vfx — 저사양 동시 상한·생성량 50% 캡 ===');
{
  const hi = makeV143();
  const capHi = hi.V.effectiveCaps();
  ok('고사양 상한 유지 — 리본 4 · 임팩트 8 · 스파크 16 · 마커 6', capHi.ribbon === 4 && capHi.impact === 8 && capHi.spark === 16 && capHi.marker === 6 && capHi.low === false, capHi);
  const scHi = fakeScene();
  ok('고사양 sparks(count 40, particleScale 1) → 16개', hi.V.sparks(scHi, 0, 1, 0, { count: 40, color: 0xffe400 }) === 16 && hi.V._sparks.length === 16, hi.V._sparks.length);
  hi.V.clear(scHi);

  const lo = makeV143();
  lo.W.quality = 'low';   /* 실제 저사양 등급 — 기존 W.lowspec 플래그 없이도 감지 */
  const capLo = lo.V.effectiveCaps();
  ok('저사양 상한 50% — 리본 2 · 임팩트 4 · 스파크 8 · 마커 3 · low true', capLo.ribbon === 2 && capLo.impact === 4 && capLo.spark === 8 && capLo.marker === 3 && capLo.low === true, capLo);
  const scLo = fakeScene();
  const made = lo.V.sparks(scLo, 0, 1, 0, { count: 40, color: 0xffe400 });
  ok('저사양 sparks(count 40) — 생성 8개 · 동시 8개 상한', made === 8 && lo.V._sparks.length === 8, { made, active: lo.V._sparks.length });
  for (let i = 0; i < 12; i++) lo.V.impact(scLo, 'crack', i, 0, { sakuga: false });
  ok('저사양 crack 12연발 — 임팩트 동시 4개 상한', lo.V.impacts.length === 4, lo.V.impacts.length);
  for (let i = 0; i < 8; i++) lo.V.marker(scLo, i, 0, {});
  ok('저사양 마커 8연발 — 동시 3개 상한', lo.V.markers.length === 3, lo.V.markers.length);
  const loByPs = makeV143(); loByPs.W.particleScale = 0.5;
  ok('particleScale 0.5(저FPS 감지 포함) — 저사양으로 판정', loByPs.V.effectiveCaps().low === true && loByPs.V.effectiveCaps().spark === 8);
}

/* ================================================================ [E] v144 True-3D VFX 캡 */
function makeV144() {
  const win = { THREE: THREE, CPL: { W: {} } };
  const sandbox = { window: win, console, Math, Date, Float32Array, Object, Array, String, Number, isFinite, isNaN, JSON, performance };
  vm.createContext(sandbox);
  vm.runInContext(read('js/petland-v144-true3d-vfx.js'), sandbox, { filename: 'js/petland-v144-true3d-vfx.js' });
  return { D: win.CPL, W: win.CPL.W, V: win.CPL.V144VFX };
}

section('=== [E] petland-v144-true3d-vfx — 저사양 동시 상한·파편/아크 생성량 50% 캡 ===');
{
  const hi = makeV144();
  const cHi = hi.V.effectiveCaps();
  ok('고사양 상한 유지 — 충격파 6 · 낙뢰 8 · 파편 72 · 궁극기 2', cHi.shocks === 6 && cHi.strikes === 8 && cHi.shards === 72 && cHi.ults === 2 && cHi.low === false, cHi);
  const scHi = new THREE.Scene();
  const madeHi = hi.V.createSparkBurst({ x: 0, y: 1, z: 0, scene: scHi }, 0xffe84a, 10);
  ok('고사양 createSparkBurst(10) → 10개', madeHi === 10 && hi.V.shards.length === 10, madeHi);
  hi.V.clear(scHi);

  const lo = makeV144();
  lo.W.quality = 'low';
  const cLo = lo.V.effectiveCaps();
  ok('저사양 상한 50% — 충격파 3 · 낙뢰 4 · 파편 36 · 궁극기 1 · low true', cLo.shocks === 3 && cLo.strikes === 4 && cLo.shards === 36 && cLo.ults === 1 && cLo.low === true, cLo);
  const scLo = new THREE.Scene();
  const madeLo = lo.V.createSparkBurst({ x: 0, y: 1, z: 0, scene: scLo }, 0xffe84a, 10);
  ok('저사양 createSparkBurst(10) → 5개(50% 캡)', madeLo === 5 && lo.V.shards.length === 5, madeLo);
  for (let i = 0; i < 6; i++) lo.V.createSparkBurst({ x: 0, y: 1, z: 0, scene: scLo }, 0xffe84a, 24);
  ok('저사양 파편 연발 — 동시 상한 36 유지', lo.V.shards.length === 36, lo.V.shards.length);
  lo.V.clear(scLo);
  for (let i = 0; i < 5; i++) lo.V.shockwave(scLo, i, 0, { r1: 3.4, life: 0.4 });
  ok('저사양 shockwave 5연발 — 동시 3개 상한 · 아크 리본 2개(4→2) · 파편은 최소 유지', lo.V.shocks.length === 3 && lo.V.shocks[0].parts.length === 2 && lo.V.shards.length > 0, { shocks: lo.V.shocks.length, parts: lo.V.shocks[0].parts.length, shards: lo.V.shards.length });
  lo.V.clear(scLo);
}

/* ================================================================ [F] Sakuga 캡 · hidden step */
section('=== [F] petland-sakuga-vfx — 동시 상한 30→15 · hidden step 정지 ===');
function loadSakuga() {
  const listeners = {};
  const rafQ = [];
  const doc = { hidden: false, addEventListener(t, fn) { listeners[t] = fn; } };
  const win = { THREE: THREE, CPL: { W: {} }, document: doc, requestAnimationFrame(cb) { rafQ.push(cb); return rafQ.length; }, cancelAnimationFrame() { }, performance: { now: () => 0 } };
  const sandbox = {
    window: win, console, Math, Date, Float32Array, Object, Array, String, Number, isFinite, isNaN, JSON, performance: win.performance,
    document: doc, requestAnimationFrame: win.requestAnimationFrame, cancelAnimationFrame: win.cancelAnimationFrame
  };
  sandbox.CPL = win.CPL;
  vm.createContext(sandbox);
  vm.runInContext(read('js/petland-sakuga-vfx.js'), sandbox, { filename: 'js/petland-sakuga-vfx.js' });
  return { win, W: win.CPL.W, SAK: win.Sakuga, doc, listeners, rafQ };
}
{
  const sk = loadSakuga();
  ok('고사양 Sakuga 상한 30', sk.SAK.sakCap() === 30 && sk.SAK._sakLow() === false);
  sk.W.quality = 'low';
  ok('저사양(quality low) Sakuga 상한 15 (50% 캡)', sk.SAK.sakCap() === 15 && sk.SAK._sakLow() === true);
  sk.W.quality = 'high'; sk.W.lowFps = true;
  ok('지속 저FPS(W.lowFps) — Sakuga 상한 15', sk.SAK.sakCap() === 15);
  sk.W.lowFps = false;
  /* v168: Sakuga 2D 플립북·rAF 루프 폐지 — _step/_kick 은 무동작, effect 배열은 항상 비어 있다(3D 우회만) */
  sk.doc.hidden = true;
  let stepOk = true; try { sk.SAK._step(1000); } catch (e) { stepOk = false; }
  ok('hidden — v168 rAF 루프 폐지: _step 무해 무동작 · rAF 예약 0 · effect 0', stepOk && sk.rafQ.length === 0 && sk.SAK.effect.length === 0, { raf: sk.rafQ.length, eff: sk.SAK.effect.length });
  sk.doc.hidden = false;
  sk.SAK._step(1000);
  ok('복귀 — v168 은 재개할 2D 플립북이 없다 (rAF 0 · effect 0 · 3D 엔진이 진행)', sk.rafQ.length === 0 && sk.SAK.effect.length === 0, { raf: sk.rafQ.length, eff: sk.SAK.effect.length });
}

/* ================================================================ [G] world FX 풀·tickShadow · arcade 적응 DPR */
section('=== [G] petland-world createFX/tickShadow · petland-arcade svAdaptQuality ===');
{
  const WORLD = read('js/petland-world.js');
  const cfx = WORLD.slice(WORLD.indexOf('const FX3D_BUDGET_HIGH = 5, FX3D_BUDGET_LOW = 3;'), WORLD.indexOf('function addClouds('));
  /* v168: W.createFX 는 2D 스프라이트 풀 폐지 → 3D 전용(LowPolyVFX 파편 · 3D 충격파). Sprite 생성 0. */
  function runCreateFX(W) {
    const calls = { sparks: 0, smoke: 0, impact: 0, shock: 0, upd: 0 };
    const noop = function () {};
    const THREE = {
      Mesh: noop, MeshBasicMaterial: noop, MeshLambertMaterial: noop, Group: noop,
      OctahedronGeometry: noop, OctahedronBufferGeometry: noop, IcosahedronGeometry: noop, TetrahedronGeometry: noop,
      BoxGeometry: noop, ConeGeometry: noop, TorusGeometry: noop, InstancedMesh: noop, DynamicDrawUsage: 1,
      Matrix4: noop, Vector3: noop, Quaternion: noop, Euler: noop, Color: noop,
      NormalBlending: 1, AdditiveBlending: 2, DoubleSide: 2, Sprite: function () { throw new Error('v168: createFX 는 Sprite 를 만들지 않는다'); }, SpriteMaterial: function () { throw new Error('v168: createFX 는 SpriteMaterial 을 쓰지 않는다'); }
    };
    const LowPolyVFX = { attach() {}, sparks() { calls.sparks++; return 1; }, smoke() { calls.smoke++; return 1; }, spikes() { return 1; }, pillar() { return {}; }, burst() { calls.sparks++; return { total: 1 }; }, update() {}, clear() {} };
    const sandbox = { W, D: {}, THREE, console, Math, TAU: Math.PI * 2, Float32Array, LowPolyVFX, performance: { now: () => 0 }, isFinite };
    sandbox.window = sandbox; sandbox.self = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(cfx, sandbox, { filename: 'world-createFX' });
    sandbox.D.V143VFX = { update() { calls.upd++; }, impact() { calls.impact++; return { kind: 'crack' }; } };
    sandbox.D.V144VFX = { shockwave() { calls.shock++; return {}; } };
    const scene = { children: [], add(o) { this.children.push(o); }, remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); } };
    const fx = W.createFX(scene);
    return { scene, fx, calls, sandbox };
  }
  const WHi = { quality: 'high', particleScale: 1, ASSETS: { vfx: {} }, vfxTex: () => null };
  const hi = runCreateFX(WHi);
  hi.fx.burst(0, 0, 0, { count: 10 });
  ok('world createFX 고사양 burst(10) → 3D 파편(LowPolyVFX.sparks) · Sprite 0', hi.calls.sparks >= 1 && hi.scene.children.length === 0, { sparks: hi.calls.sparks, sprites: hi.scene.children.length });
  hi.fx.ring(0, 0, { color: 0xffd45e, r0: 0.4, r1: 4.2, life: 0.5 });
  ok('world createFX ring(큰 충격) → 3D 균열 데칼(V143VFX.impact crack)', hi.calls.impact === 1 && hi.scene.children.length === 0, hi.calls);
  hi.fx.update(0.016);
  ok('world createFX update → V143VFX.update(dt) 위임 · 예산 리셋', hi.calls.upd === 1);
  ok('world createFX 지속 저FPS(W.lowFps) 에서도 Sprite 0', (() => { const l = runCreateFX({ quality: 'high', particleScale: 1, lowFps: true }); l.fx.burst(0, 0, 0, { count: 10 }); return l.scene.children.length === 0 && l.calls.sparks >= 1; })());

  /* tickShadow 주기 0.11 → 0.25s */
  const tsSrc = WORLD.slice(WORLD.indexOf('W.tickShadow = function(light, dt){'), WORLD.indexOf('/* ================================================================== 공용 FX'));
  function runTick(W) {
    const sandbox = { W, console };
    vm.createContext(sandbox);
    vm.runInContext(tsSrc, sandbox, { filename: 'world-tickShadow' });
    return W.tickShadow;
  }
  const Wt = { quality: 'high' };
  const tick = runTick(Wt);
  const light = { shadow: { needsUpdate: false }, userData: {} };
  tick(light, 0.05); tick(light, 0.05); tick(light, 0.05);   /* 0.15 > 0.11 */
  ok('tickShadow 고사양 — 0.15초(3프레임)에 갱신(0.11s 주기)', light.shadow.needsUpdate === true);
  light.shadow.needsUpdate = false; Wt.quality = 'low';
  for (let i = 0; i < 4; i++) tick(light, 0.05);            /* 0.20 ≤ 0.25 → 아직 */
  const notYet = light.shadow.needsUpdate === false;
  tick(light, 0.05);                                        /* 0.25 경계 */
  const atBoundary = light.shadow.needsUpdate;
  tick(light, 0.05);                                        /* 0.30 > 0.25 → 갱신 */
  ok('tickShadow 저사양 — 0.25s(4Hz) 주기: 0.20초까지 스킵 · 0.30초에 갱신', notYet && light.shadow.needsUpdate === true, { atBoundary });

  /* svAdaptQuality — 하향 후 1.6초 상향 잠금 · 절대 하한 0.7 */
  const ARC = read('js/petland-arcade.js');
  const lowSpecSrc = ARC.slice(ARC.indexOf('function svLowSpec(S){'), ARC.indexOf('/* Lv.0(미보유) 자석 반경'));
  const adaptSrc = ARC.slice(ARC.indexOf('/* v44 최적화: 적 수·실측 프레임 시간에 따른 적응형 렌더 해상도(DPR)'), ARC.indexOf('/* v59(?v=59): 달리며 자동 공격'));
  function makeAdapt(basePr, quality) {
    const st = { now: 0, pr: basePr, sets: [] };
    const sandbox = {
      console, Math, performance: { now: () => st.now },
      W: { quality: quality || 'low', particleScale: 0.5, autoFps: 0, renderer: { setPixelRatio(v) { st.pr = v; st.sets.push(v); }, getPixelRatio() { return st.pr; } } },
      SV_LOW_DPR_FLOOR: 0.45, SV_SAFE_MIN_DPR: 1.15
    };
    vm.createContext(sandbox);
    vm.runInContext(lowSpecSrc + '\n' + adaptSrc, sandbox, { filename: 'arcade-adapt' });
    return { sandbox, st, adapt: sandbox.svAdaptQuality };
  }
  const A = makeAdapt(1.75, 'low');
  const S = { _basePr: 1.75, _qMul: 1, _qAcc: 0, _qN: 0, _qLast: 0, _qDownAt: 0, _qFastAcc: 0, _aliveCount: 10 };
  let frames = 0;
  const step = (ms, dt) => { A.st.now += ms; A.adapt(dt, S); frames++; };
  /* 하향 — 30ms(33fps) 프레임이 8개 모이면 1단계(0.84) 하향 */
  let firstDrop = null;
  for (let i = 0; i < 40 && firstDrop === null; i++) { step(30, 1 / 30); if (S._qMul < 1) firstDrop = { mul: S._qMul, pr: A.st.pr, frames }; }
  ok('svAdaptQuality 저사양 — 30ms 8프레임 평균 → 1단계 하향(0.84) · 픽셀비 1.75×0.84', !!firstDrop && Math.abs(firstDrop.mul - 0.84) < 1e-6 && Math.abs(firstDrop.pr - 1.75 * 0.84) < 1e-6, firstDrop);
  for (let i = 0; i < 1000 && S._qMul > 0.45 + 1e-6; i++) step(30, 1 / 30);   /* 하한 0.45 까지 계속 하향 */
  ok('계속 느림 → 승수 하한 0.45 · 실제 픽셀비는 안전 하한 1.15 (1.75×0.45=0.7875 < 1.15 → 1.15 로 고정)', Math.abs(S._qMul - 0.45) < 1e-6 && Math.abs(A.st.pr - 1.15) < 1e-6, { mul: S._qMul, pr: A.st.pr });
  const mulAfterDown = S._qMul; const downAt = S._qDownAt;
  /* 회복 잠금 — 하향 직후 1.6초 동안은 60fps 여도 상향 없음 */
  let elapsedAtUp = null;
  for (let i = 0; i < 400 && elapsedAtUp === null; i++) {
    step(16.7, 1 / 60);
    const elapsed = A.st.now - downAt;
    if (S._qMul !== mulAfterDown) elapsedAtUp = elapsed;
  }
  ok('하향 직후 1.6초 잠금 — 60fps 여도 즉시 상향 안 함', mulAfterDown === 0.45 && elapsedAtUp !== null && elapsedAtUp >= 1600, { lockMs: 1600, firstUpMs: elapsedAtUp === null ? null : Math.round(elapsedAtUp) });
  ok('잠금 해제 후 1단계 상향 — 0.45×1.08=0.486 · 잠금(1.6s)+빠름 0.6s 창 안에 회복', Math.abs(S._qMul - 0.486) < 1e-6 && elapsedAtUp >= 1600 && elapsedAtUp <= 2800, { mul: S._qMul, firstUpMs: elapsedAtUp === null ? null : Math.round(elapsedAtUp) });

  /* 절대 하한 1.15 (v160 #68173) — basePr 1.0 에서 floor 0.45 여도 픽셀비 1.15 밑으로 안 내려간다 */
  const B = makeAdapt(1.0, 'low');
  const S2 = { _basePr: 1.0, _qMul: 1, _qAcc: 0, _qN: 0, _qLast: 0, _qDownAt: 0, _qFastAcc: 0, _aliveCount: 10 };
  for (let i = 0; i < 200; i++) { B.st.now += 30; B.adapt(1 / 30, S2); }
  const minSet = Math.min.apply(null, B.st.sets);
  ok('승수 0.45 하한 + 절대 픽셀비 하한 1.15 — basePr 1.0 이어도 1.15 미만 없음', Math.abs(S2._qMul - 0.45) < 1e-6 && minSet >= 1.15 - 1e-9 && Math.abs(B.st.pr - 1.15) < 1e-6, { mul: S2._qMul, minSet, pr: B.st.pr });
}

/* ================================================================ [H] rAF 백그라운드/일시정지 가드 점검 */
section('=== [H] rAF 백그라운드/일시정지 가드 — petland.js · game.js ===');
{
  const PET = read('js/petland.js');
  ok('petland.js — document.hidden 이면 업데이트·렌더 0 (백그라운드 탭 정지)', /if \(document\.hidden\) return;\s*\/\* ① 백그라운드 탭/.test(PET));
  ok('petland.js — 모달/시트 열림 worldBlocked() 시 field·cafe·arena·dungeon 렌더 스킵', (PET.match(/if \(worldBlocked\(\)\) return;/g) || []).length === 4);
  ok('petland.js — 오락실 일시정지 메뉴(#arcadePause) 열림 시 rAF 스킵', PET.indexOf("if (_pd && _pd.open) return;") >= 0);
  const GAME = read('js/game.js');
  ok('game.js — frame() 진입 시 document.hidden 스킵 가드 추가', GAME.indexOf("if (typeof document !== 'undefined' && document.hidden) return;") >= 0 && GAME.indexOf('백그라운드 탭 — 업데이트·렌더 스킵') >= 0);
  ok('game.js — 저사양 파티클 50% 캡 + 풀 상한(_fxTrim) 배선', GAME.indexOf('function _fxCap(){ return _fxLow() ? 0.5 : 1; }') >= 0 && (GAME.match(/_fxTrim\(FX\./g) || []).length === 3);
}

console.log('\nv149 lowspec phase2 test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n  - ' + FAILS.join('\n  - ')); process.exit(1); }
process.exit(0);
