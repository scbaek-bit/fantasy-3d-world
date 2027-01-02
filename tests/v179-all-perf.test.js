/* v179 병렬 4 — 팡팡 러시! · 몬스터 웨이브! · 본게임/마을 그래픽 깨짐·끊김 근본 대수술 + 무기 투사체 시인성 대수술
   실행: node tests/v179-all-perf.test.js  (순수 Node 정적 + 수치/VM 시뮬레이션 · Playwright/Chromium/스크린샷 0)
   [0] 문법 — node --check js/petland-arcade.js · js/petland-world.js · 번들 11개 무접촉
   [1] DPR 하한 — lowspec(bundle-v121-perf.js 원문 그대로 VM 로드) 튜닝 전 0.85/0.90 → 후 1.0 고정
                   · 지속 10fps 시뮬: 튜닝 전 픽셀비 0.85 추락 vs 튜닝 후 하한 1.0 · 모바일 그림자 주기 100→250ms
   [2] 광원·그림자 — 모바일 아케이드 shadowMap OFF(+본게임 복귀 시 프리셋 복원) · 그림자 맵 1024→512 · near 0.1→0.5
                   · 몬스터 웨이브! 모바일 PointLight 3→0 · 본게임 필드 PointLight 4→0 · 카페 2→1 · 결투장 near 0.5
   [3] 프레임 끊김 — arcadeCatchupStep 안전 가드(지속 ≤13fps 에서 보정 0 · 16fps 보정 유지 · v177 계약 보존)
                   · 서바이벌 DRS 하한 min(base,1.15) · 하향 최소 간격 700ms(출렁임 차단)
   [4] Draw call·오버드로우 — 속도선 20개 개별 Mesh → InstancedMesh 1개(+1콜) · 발밑 금색 링 → 은은한 접지 그림자
   [5] 무기 투사체(44671) — 무기별 +40~45% 크기·굵기·채도 + 단검 시안/은백 2색 · OVERDRIVE 세로줄 가장자리 12% 초슬림
   [6] GC 0 · blur 0 유지 — 투사체 렌더 블록 new THREE.* 0 · 추가 드로우콜 0(4계열 InstancedMesh 유지) · blur( 신규 0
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
const SWD = read('js/petland-world.js');
const B121 = read('js/bundle-v121-perf.js');
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const num = (src, name) => { const m = new RegExp('const ' + name + ' = (-?[0-9.]+)').exec(src); return m ? +m[1] : NaN; };

/* ================================================================ [0] 문법 */
section('[0] 문법 · 번들 11개 무접촉');
for (const f of ['js/petland-arcade.js', 'js/petland-world.js']) {
  let okc = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
  ok('node --check ' + f, okc, msg);
}
{
  const bundles = fs.readdirSync(P('js')).filter((n) => /^bundle-.*\.js$/.test(n));
  const leaked = bundles.filter((n) => /RUSH_V179_|rushV179|v179 병렬4/.test(read('js/' + n)));
  ok('번들 11개 무접촉 — v179 상수·튜너는 단독 JS 에만(번들 내 0건)', bundles.length === 11 && leaked.length === 0, leaked);
}

/* ================================================================ [1] lowspec DPR 하한 (VM 실동작) */
section('[1] 저사양 DPR 하한 — 0.85/0.90 → 1.0 고정 · 모바일 그림자 250ms (bundle-v121-perf lowspec 원문 VM)');
{
  ok('상수 — RUSH_V179_DPR_FLOOR 1.0 · SHADOW_MS 250 · CAM_NEAR 0.5 · CATCHUP_EMA_MAX 0.075 · SV_DOWN_GAP_MS 700',
    num(SARC, 'RUSH_V179_DPR_FLOOR') === 1.0 && num(SARC, 'RUSH_V179_SHADOW_MS') === 250 && num(SARC, 'RUSH_V179_CAM_NEAR') === 0.5 &&
    num(SARC, 'RUSH_V179_CATCHUP_EMA_MAX') === 0.075 && num(SARC, 'RUSH_V179_SV_DOWN_GAP_MS') === 700);
  ok('arcade 로드 시 튜너 즉시 실행 + W 노출', /function rushV179TuneLowspec\(\)\{/.test(SARC) && /try \{ rushV179TuneLowspec\(\); \} catch \(e\) \{\}/.test(SARC) && /W\.rushV179TuneLowspec = rushV179TuneLowspec;/.test(SARC));

  const m0 = B121.indexOf('/* ─── [2/3] petland-lowspec.js ─── */');
  const m1 = B121.indexOf('/* ─── [3/3] petland-perf-hud.js ─── */');
  ok('lowspec 청크 추출(bundle-v121-perf.js 원문)', m0 > 0 && m1 > m0);
  const CH = B121.slice(m0, m1);

  /* arcade 의 튜너 함수를 그대로 떼어 실행할 수 있게 new Function 으로 */
  const tuneSrc = SARC.slice(SARC.indexOf('function rushV179TuneLowspec(){'), SARC.indexOf('try { rushV179TuneLowspec(); } catch (e) {}'));
  const mkTune = (win) => new Function('window', 'RUSH_V179_DPR_FLOOR', 'RUSH_V179_SHADOW_MS', tuneSrc + '\nreturn rushV179TuneLowspec;')(win, 1.0, 250);

  function bootLowspec() {
    const clock = { t: 1000 };
    const rec = { pr: [], renders: 0 };
    const renderer = {
      _pr: 2.0,
      shadowMap: { enabled: true, autoUpdate: true, type: 2, needsUpdate: false },
      setPixelRatio(v) { rec.pr.push(+v); this._pr = +v; },
      getPixelRatio() { return this._pr; },
      render() { rec.renders++; return true; },
      getContext() { return null; },
      capabilities: { getMaxAnisotropy() { return 8; } }
    };
    const W = {
      renderer, isMobile: true, quality: 'mid', qualityMode: 'auto', _autoTier: 'mid', shadowSize: 512, particleScale: 0.8, dprCap: 1.25,
      QUALITY_PRESETS: {
        low: { dpr: 1.0, shadow: false, shadowSize: 512, particle: 0.5 },
        mid: { dpr: 1.25, shadow: true, shadowSize: 512, particle: 0.8 },
        high: { dpr: 1.5, shadow: true, shadowSize: 1024, particle: 1.0 }
      },
      setQuality(q) { const p = this.QUALITY_PRESETS[this._autoTier] || this.QUALITY_PRESETS.mid; this.quality = this._autoTier; this.dprCap = p.dpr; renderer.setPixelRatio(p.dpr); return { mode: q, tier: this.quality }; },
      tex: {}, shadowTex: {}
    };
    const win = { devicePixelRatio: 2.625, innerWidth: 412, innerHeight: 915, matchMedia: () => ({ matches: true }), performance: { now: () => clock.t }, addEventListener() {}, CPL: { W } };
    win.window = win;
    const nav = { hardwareConcurrency: 8, deviceMemory: 4, maxTouchPoints: 5, userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-S911N) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', platform: 'Linux armv8l' };
    const doc = { hidden: false, addEventListener() {}, documentElement: { setAttribute() {} } };
    const sb = { window: win, document: doc, navigator: nav, console, Math, Date, Float64Array, WeakMap, Map, Set, Object, Array, Number, String, isFinite, performance: win.performance };
    vm.runInNewContext(CH, sb, { filename: 'lowspec-vm.js' });
    return { LS: win.CPL_LOWSPEC, W, renderer, clock, rec, win };
  }

  /* ---- 튜닝 전: 현행 0.85/0.90 사다리 ---- */
  const A = bootLowspec();
  ok('lowspec 로드 — ready · tier mid · 초기 DPR 1.75 (mid 상한 1.75 · 2.625 기기)', !!(A.LS && A.LS.ready) && A.LS.tier === 'mid' && near(A.renderer.getPixelRatio(), 1.75), A.LS && A.LS.status && A.LS.status().dpr);
  const stepsBefore = A.LS._internals.DPR_STEPS.slice();
  ok('튜닝 전 사다리 하단 = 0.85 · 0.90 (문제 값)', stepsBefore[0] === 0.85 && stepsBefore[1] === 0.90, stepsBefore);
  ok('튜닝 전 모바일 그림자 주기 100ms', A.LS._internals.SHADOW_THROTTLE.mobileMs === 100);
  const tuneA = mkTune(A.win);
  const tRet = tuneA();
  const stepsAfter = A.LS._internals.DPR_STEPS;
  ok('튜너 실행 — DPR_STEPS[0]·[1] = 1.0 · SHADOW_THROTTLE.mobileMs = 250 (반환 ' + tRet + ')', tRet === true && stepsAfter[0] === 1.0 && stepsAfter[1] === 1.0 && A.LS._internals.SHADOW_THROTTLE.mobileMs === 250, stepsAfter);
  ok('사다리 나머지 불변 — [1.0, 1.0, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5]', stepsAfter.join(',') === '1,1,1,1.25,1.5,1.75,2,2.5', stepsAfter);

  /* 지속 10fps 시뮬 (100ms 프레임 · 32초) — 튜닝 후: 어떤 순간에도 픽셀비 < 1.0 없음 */
  for (let i = 0; i < 330; i++) { A.clock.t += 100; A.renderer.render({}, {}); }
  const stA = A.LS.status();
  const minA = Math.min.apply(null, A.rec.pr.concat([A.renderer.getPixelRatio()]));
  ok('10fps 지속 33초 시뮬(튜닝 후) — 최저 픽셀비 ' + minA + ' ≥ 1.0 · stepIdx ' + stA.dprIndex + ' · dpr ' + stA.dpr,
    minA >= 1.0 - 1e-9 && stA.dprIndex <= 1 && stA.dpr >= 1.0 && stA.degraded === true, { min: minA, idx: stA.dprIndex, dpr: stA.dpr });
  ok('비상 하향은 실제로 일어남 — 1.75 → 1.5 → 1.25 → 1.0 기록 존재(가드가 DRS 를 죽이지 않음)', A.rec.pr.indexOf(1.5) >= 0 && A.rec.pr.indexOf(1.25) >= 0 && A.rec.pr.indexOf(1.0) >= 0, A.rec.pr.slice(0, 8));
  ok('모바일 그림자 스로틀 250ms 적용 — arcade 아닌 본게임 상태 intervalMs 250', stA.shadowThrottle.intervalMs === 250 && stA.shadowThrottle.mobileMs === 250, stA.shadowThrottle);
  ok('computeTargetPr — 비상 인덱스에서도 1.0 (2.625 기기)', (() => { const I = A.LS._internals; I.state.tier = 'mid'; I.state.stepIdx = 1; return near(I.computeTargetPr(), 1.0); })());

  /* ---- 튜닝 전(대조군): 같은 10fps 시뮬 → 0.85 까지 추락 ---- */
  const B = bootLowspec();
  for (let i = 0; i < 330; i++) { B.clock.t += 100; B.renderer.render({}, {}); }
  const stB = B.LS.status();
  const minB = Math.min.apply(null, B.rec.pr.concat([B.renderer.getPixelRatio()]));
  ok('대조군(튜닝 전) — 같은 시뮬에서 0.85 까지 추락 (전 ' + minB + ' → 후 ' + minA + ')', minB <= 0.85 + 1e-9 && stB.dprIndex === 0, { before: minB, after: minA });
  ok('전→후 최저 픽셀비: ' + minB + ' → ' + minA + ' (+' + ((minA / minB - 1) * 100).toFixed(0) + '% 픽셀 · 글씨·윤곽선 계단현상 0)',
    minA / minB >= 1.17 && near(minA, 1.0));
}

/* ================================================================ [2] 광원·그림자·near/far */
section('[2] 광원·그림자·near/far — 모바일 아케이드 그림자 OFF · 그림자 맵 512 · near 0.5 · PointLight 컷');
{
  const uaLines = SARC.split('\n').filter((l) => l.indexOf('arArcadeShadow(rr, W.quality)') >= 0);
  /* v185: 모바일 강제 OFF → 등급 기준(_v185ShOn) — 절약/자동은 OFF(접지 그림자), 높음(high)만 4Hz 경량 실시간 그림자 */
  ok('아케이드 그림자 게이트 — rush·survival 모두 _v185ShOn(low/ultra OFF · 모바일은 높음만 ON)',
    uaLines.length === 2 && /const _v185ShOn = \(W\.quality !== 'low' && W\.quality !== 'ultra'\) && \(!W\.isMobile \|\| rush185GfxProfile\(\) === 'high'\);/.test(SARC) &&
    uaLines[0].indexOf('if (_v185ShOn && rr.shadowMap)') >= 0 && uaLines[1].indexOf('if (_v185ShOn && rr.shadowMap)') >= 0 &&
    uaLines[0].indexOf('rr.shadowMap.enabled = false') >= 0 && uaLines[1].indexOf('rr.shadowMap.enabled = false') >= 0);
  ok('arcade 에 shadowMap.autoUpdate = true 문자열 0곳 유지', SARC.indexOf('shadowMap.autoUpdate = true') < 0);
  ok('아케이드 퇴장 시 그림자 복원 — 등급 프리셋 shadow !== false 면 enabled=true (low/ultra 는 계속 OFF)',
    /const _preq = W\.QUALITY_PRESETS && W\.QUALITY_PRESETS\[W\.quality\]; if \(_rrq && _rrq\.shadowMap && _preq && _preq\.shadow !== false && !_rrq\.shadowMap\.enabled\) \{ _rrq\.shadowMap\.enabled = true; W\._shadowDirty = true; \}/.test(SARC));
  ok('러시·웨이브 그림자 맵 — 모바일 512 / 데스크톱 1024 (기존 하드코딩 1024)', /const _shRes = W\.isMobile \? 512 : 1024; dir\.shadow\.mapSize\.set\(_shRes, _shRes\);/.test(SARC) && /const _shRes2 = W\.isMobile \? 512 : 1024; dir\.shadow\.mapSize\.set\(_shRes2, _shRes2\);/.test(SARC) && !/shadow\.mapSize\.set\(1024, 1024\)/.test(SARC));
  ok('러시·웨이브 카메라 near — 모바일 0.5 (near/far 2400→480 · 2800→560)', /const cam = new THREE\.PerspectiveCamera\(52, window\.innerWidth \/ window\.innerHeight, 0\.1, 240\); R\.cam = cam;\n  \/\* v179: 모바일 near 0\.1→0\.5[^\n]*\n  if \(W\.isMobile\) \{ cam\.near = RUSH_V179_CAM_NEAR;/.test(SARC) &&
    /const cam = new THREE\.PerspectiveCamera\(48, window\.innerWidth \/ window\.innerHeight, 0\.1, 280\); S\.cam = cam;\n  \/\* v179: 모바일 near 0\.1→0\.5[^\n]*\n  if \(W\.isMobile\) \{ cam\.near = RUSH_V179_CAM_NEAR;/.test(SARC));
  ok('몬스터 웨이브! PointLight — 모바일 자동/절약 0개 · 높음(high) 3개 / 데스크톱 3개 유지', /if \(i % 8 === 0 && \(!W\.isMobile \|\| rush185GfxProfile\(\) === 'high'\)\) \{ const pl = new THREE\.PointLight\(0xffb45e, 1\.35, 9, 1\.8\)/.test(SARC));
  ok('본게임 필드 PointLight — 부두 등불 2개 모바일 생략 · null 안전 갱신', /let light = null;\n      if \(!MOBILE_DEVICE\) \{ light = new THREE\.PointLight\(0xffc070, 0\.95, 12, 1\.8\);/.test(SWD) && /if \(q\.light\) q\.light\.intensity = 0\.85 \+ 0\.28 \* Math\.sin/.test(SWD));
  ok('본게임 필드 PointLight — 던전 화로 2개 모바일 생략', /const pl = new THREE\.PointLight\(0xff9a4a, 1\.05, 13, 1\.8\); if \(!MOBILE_DEVICE\) \{ pl\.position\.set\(bx, 2\.1, bz\); gateG\.add\(pl\); Fd\.dungeonFlames\.push\(pl\); \}/.test(SWD));
  ok('카페 PointLight — 모바일 1개(p1) / 데스크톱 2개 · plights[1] null 안전', /let p2 = null;\n  if \(!MOBILE_DEVICE\) \{ p2 = new THREE\.PointLight\(0xffd08c, 0\.36, 12, 2\);/.test(SWD) && /Cf\.plights = p2 \? \[p1, p2\] : \[p1\];/.test(SWD) && /if \(Cf\.plights\[1\]\) Cf\.plights\[1\]\.intensity/.test(SWD));
  ok('결투장 카메라 near — 모바일 0.5 (4200→840)', /const cam = new THREE\.PerspectiveCamera\(46, window\.innerWidth \/ window\.innerHeight, 0\.1, 420\); Ar\.cam = cam;\n  \/\* v179: 모바일 near 0\.1→0\.5[^\n]*\n  if \(MOBILE_DEVICE\) \{ cam\.near = 0\.5;/.test(SWD));
  /* 수치: 본게임 필드 씬 광원 구성 (코드에서 직접 계산) — 필드 점광원 4개(부두 2 + 화로 2) 전부 모바일 게이트, 게이트 없는 줄은 카페 p1 1개뿐 */
  const fieldPL = (SWD.match(/new THREE\.PointLight\(0xffc070/g) || []).length * 2 + (SWD.match(/new THREE\.PointLight\(0xff9a4a/g) || []).length * 2;
  const plLines = SWD.split('\n').filter((l) => l.indexOf('new THREE.PointLight(') >= 0);
  const gated = plLines.filter((l) => l.indexOf('if (!MOBILE_DEVICE)') >= 0);
  const ungated = plLines.filter((l) => l.indexOf('if (!MOBILE_DEVICE)') < 0);
  ok('필드 씬 점광원 — 모바일 4개→0개 (부두 2 + 화로 2 전부 !MOBILE_DEVICE 게이트) · 남은 비게이트 1줄은 카페 p1(의도)',
    fieldPL === 4 && plLines.length === 4 && gated.length === 3 && ungated.length === 1 && ungated[0].indexOf('0xffc27a') >= 0, { fieldPL, total: plLines.length, gated: gated.length, ungated: ungated.length });
}

/* ================================================================ [3] 프레임 끊김 — 캐치업 가드 · 서바이벌 DRS */
section('[3] 프레임 끊김 — arcadeCatchupStep 스파이럴 가드 · 서바이벌 DRS 하한/간격');
{
  const c0 = SARC.indexOf('function arcadeCatchupStep(kind, dt){');
  const c1 = SARC.indexOf('W.updateArcade = function', c0);
  const src = SARC.slice(c0, c1);
  ok('안전 가드 소스 — EMA 0.075 초과 시 보정 0 · 공백(>0.16s) 시 EMA 초기화 · 배열/THREE 할당 0',
    /const _ema = AR\._v179CatchEma \? \(AR\._v179CatchEma \+ \(real - AR\._v179CatchEma\) \* 0\.3\) : real;/.test(src) && /if \(_ema > 0\.075\) return 0;/.test(src) &&
    /if \(real > 0\.16\) \{ AR\._v179CatchEma = 0; return 0; \}/.test(src) && !/\[\]/.test(src) && !/new THREE\./.test(src));
  ok('v177 계약 보존 — 보정 상한 식 · updateArcade 호출 형태 그대로',
    /Math\.min\(RUSH_V177_CATCHUP_MAX, real - dt\)/.test(SARC) && num(SARC, 'RUSH_V177_CATCHUP_MAX') === 0.05 &&
    /const _ex = arcadeCatchupStep\('rush', dt\); if \(_ex > 0\) updateRush\(_ex, _in\); updateRush\(dt, _in\);/.test(SARC) &&
    /const _ex = arcadeCatchupStep\('survival', dt\); if \(_ex > 0\) updateSurvival\(_ex, _in\); updateSurvival\(dt, _in\);/.test(SARC));

  const mkCatch = (AR, perf) => new Function('AR', 'performance', 'RUSH_V177_CATCHUP_MAX', src + '\nreturn arcadeCatchupStep;')(AR, perf, 0.05);
  /* (1) v177 원래 추적 시나리오 그대로 — 가드가 정상 보정을 건드리지 않는다 */
  {
    let now = 5000; const AR = {}; const perf = { now: () => now };
    const fn = mkCatch(AR, perf);
    const r0 = fn('rush', 1 / 60); now += 16.7; const r60 = fn('rush', 1 / 60);
    now += 62.5; const r16 = fn('rush', 0.05); now += 90; const r11 = fn('rush', 0.05);
    now += 200; const rBig = fn('rush', 0.05); now += 62.5; const rSw = fn('survival', 0.05); now += 62.5; const rSv = fn('survival', 0.05);
    ok('v177 추적 재현 — 첫 0 · 60fps 0 · 16fps +0.0125 · 11fps +0.04 · 200ms 공백 0 · 종목 전환 0 · survival 16fps +0.0125',
      r0 === 0 && r60 === 0 && near(r16, 0.0125, 0.001) && near(r11, 0.04, 0.001) && rBig === 0 && rSw === 0 && near(rSv, 0.0125, 0.001),
      { r16, r11, rSv });
  }
  /* (2) 지속 16fps — 보정 유지 (EMA 0.0625 < 0.075) */
  {
    let now = 9000; const AR = {}; const perf = { now: () => now };
    const fn = mkCatch(AR, perf); fn('rush', 0.05);
    const out = []; for (let i = 0; i < 30; i++) { now += 62.5; out.push(fn('rush', 0.05)); }
    ok('지속 16fps 30프레임 — 전부 +0.0125 보정 유지(스파이럴 가드 오작동 0)', out.every((v) => near(v, 0.0125, 0.001)), out.slice(0, 5));
  }
  /* (3) 지속 12fps (83.3ms) — EMA 가 0.075 초과 → 보정 0 (dt 2배 실행으로 더 느려지는 악순환 차단) */
  {
    let now = 12000; const AR = {}; const perf = { now: () => now };
    const fn = mkCatch(AR, perf); fn('rush', 0.05);
    const out = []; for (let i = 0; i < 30; i++) { now += 83.3; out.push(fn('rush', 0.05)); }
    const nonzero = out.filter((v) => v > 0).length;
    ok('지속 12fps 30프레임 — 보정 0회 (구 동작: 매 프레임 +0.0333 · 업데이트 1.66배 → 스파이럴)', nonzero === 0 && out.every((v) => v === 0), { nonzero, first: out.slice(0, 4) });
  }
  /* (4) 10fps (100ms) — 상한 0.16 이내여도 EMA 초과로 0 */
  {
    let now = 15000; const AR = {}; const perf = { now: () => now };
    const fn = mkCatch(AR, perf); fn('rush', 0.05);
    const out = []; for (let i = 0; i < 10; i++) { now += 100; out.push(fn('rush', 0.05)); }
    ok('지속 10fps — 보정 0 (구 동작: 매 프레임 +0.05 = 업데이트 2배)', out.every((v) => v === 0), out.slice(0, 3));
  }
  /* (5) 12fps 구간 뒤 16fps 회복 — EMA 가 풀리며 2프레임 뒤 보정 재개 */
  {
    let now = 18000; const AR = {}; const perf = { now: () => now };
    const fn = mkCatch(AR, perf); fn('rush', 0.05);
    for (let i = 0; i < 10; i++) { now += 83.3; fn('rush', 0.05); }
    now += 62.5; const a = fn('rush', 0.05); now += 62.5; const b = fn('rush', 0.05); now += 62.5; const c = fn('rush', 0.05);
    ok('12fps → 16fps 회복 — EMA 감쇠 1프레임 뒤 보정 재개(0 → 0.0125 → 0.0125)', a === 0 && near(b, 0.0125, 0.001) && near(c, 0.0125, 0.001), { a, b, c });
  }
  /* (6) 긴 공백 뒤 — 보정 0 + EMA 초기화 */
  {
    let now = 21000; const AR = {}; const perf = { now: () => now };
    const fn = mkCatch(AR, perf); fn('rush', 0.05);
    for (let i = 0; i < 5; i++) { now += 83.3; fn('rush', 0.05); }
    now += 500; const gap = fn('rush', 0.05); now += 62.5; const back = fn('rush', 0.05);
    ok('500ms 공백 — 보정 0 · EMA 초기화 후 16fps 보정 재개', gap === 0 && near(back, 0.0125, 0.001), { gap, back });
  }

  /* ---- 서바이벌 자체 DRS (svAdaptQuality) — 실동작 추출 ---- */
  const q0 = SARC.indexOf('function svAdaptQuality(dt, S){');
  const q1 = SARC.indexOf('/* v59(?v=59): 달리며 자동 공격 무끊김', q0);
  ok('svAdaptQuality 추출', q0 > 0 && q1 > q0);
  ok('하한식 — v185: max(min(기본, 등급별 _floorPr), 기본×mul) · 기본 1.15(SV_SAFE_MIN_DPR) 유지 · 모바일 등급별 1.0/1.25/1.5',
    /const pr = Math\.max\(Math\.min\(S\._basePr, _floorPr\), S\._basePr \* mul\);/.test(SARC) && /let _floorPr = SV_SAFE_MIN_DPR;/.test(SARC) && !/const pr = Math\.max\(SV_SAFE_MIN_DPR, S\._basePr \* mul\);/.test(SARC));
  ok('하향 간격 — canDown(RUSH_V179_SV_DOWN_GAP_MS 700ms) 하향 조건에 포함', /const canDown = !\(S\._qDownAt > 0\) \|\| \(now - S\._qDownAt\) >= RUSH_V179_SV_DOWN_GAP_MS;/.test(SARC) && /if \(\(avg > slowMs \|\| alive > aliveHi\) && mul > floor && canDown\) \{/.test(SARC));

  function mkAdapt() {
    const rec = { pr: [], now: 1000 };
    const W = { quality: 'mid', particleScale: 1, renderer: { setPixelRatio(v) { rec.pr.push(+v); } } };
    const fn = new Function('W', 'performance', 'svLowSpec', 'SV_LOW_DPR_FLOOR', 'SV_SAFE_MIN_DPR', 'RUSH_V179_SV_DOWN_GAP_MS',
      SARC.slice(q0, q1) + '\nreturn svAdaptQuality;')(W, { now: () => rec.now }, () => false, 0.45, 1.15, 700);
    return { fn, rec };
  }
  /* low 등급(기본 DPR 1.0): 30fps 프레임에서 2초 시뮬 — 픽셀비 1.0 고정 · 하향 횟수 700ms 간격으로 제한 */
  {
    const a = mkAdapt(); const S = { _basePr: 1.0, _qMul: 1, _qAcc: 0, _qN: 0, _qLast: 0, _qDownAt: 0, _aliveCount: 20 };
    let downs = 0, last = 1;
    for (let i = 0; i < 60; i++) { a.rec.now += 33; a.fn(0.033, S); if (S._qMul < last - 1e-9) { downs++; last = S._qMul; } }
    ok('low 등급(기본 1.0) 2초 시뮬 — 픽셀비 기록 0건(1.0 상향/하향 출렁임 0) · 하향 ' + downs + '회(700ms 간격)',
      a.rec.pr.every((v) => near(v, 1.0)) && downs >= 1 && downs <= 4, { pr: a.rec.pr, downs });
  }
  /* mid 등급(기본 1.75): 충분히 오래 40fps — 바닥 1.15 아래로 안 내려감 · 하향 간격 덕분에 급추락 없음 */
  {
    const a = mkAdapt(); const S = { _basePr: 1.75, _qMul: 1, _qAcc: 0, _qN: 0, _qLast: 0, _qDownAt: 0, _aliveCount: 20 };
    let downs = 0, last = 1;
    for (let i = 0; i < 400; i++) { a.rec.now += 33; a.fn(0.033, S); if (S._qMul < last - 1e-9) { downs++; last = S._qMul; } }
    const minPr = Math.min.apply(null, a.rec.pr);
    ok('mid 등급(기본 1.75) 13초 시뮬 — 하한 1.15 유지 · 하향 ' + downs + '회(구 0.6초당 1회 → 최소 700ms 간격) · 최저 ' + minPr,
      downs >= 1 && downs <= 9 && minPr >= 1.15 - 1e-9 && near(minPr, 1.15), { downs, min: minPr });
    ok('해상도 출렁임(깜빡임) 억제 — 2초 안 하향 횟수 700ms 간격 상한(≤3회)', (() => {
      const b = mkAdapt(); const S2 = { _basePr: 1.75, _qMul: 1, _qAcc: 0, _qN: 0, _qLast: 0, _qDownAt: 0, _aliveCount: 20 };
      let d = 0, l = 1; for (let i = 0; i < 60; i++) { b.rec.now += 33; b.fn(0.033, S2); if (S2._qMul < l - 1e-9) { d++; l = S2._qMul; } }
      return d >= 1 && d <= 3;
    })());
  }
}

/* ================================================================ [4] Draw call · 오버드로우 */
section('[4] Draw call·오버드로우 — 속도선 20메시→InstancedMesh 1개 · 발밑 링→접지 그림자');
{
  ok('속도선 — InstancedMesh 1개(20 인스턴스)로 통합', /const sim = new THREE\.InstancedMesh\(sg, smat, 20\); sim\.frustumCulled = false; sim\.renderOrder = 4; sim\.count = 0; sim\.visible = false;/.test(SARC) && /sc\.add\(sim\); R\.speedLineMesh = sim;/.test(SARC));
  ok('속도선 — 개별 Mesh 생성 0 (구: for 20개 new THREE.Mesh(sg, mat) + 전용 재질 20개)', !/const m = new THREE\.Mesh\(sg, mat\); const side = i % 2 \? 1 : -1;/.test(SARC));
  ok('속도선 갱신 — setMatrixAt/setColorAt(밝기=구 opacity, Additive 등가) · count 동적', /_sim\.setMatrixAt\(_sn, m4\); col4\.setHex\(d\.col != null \? d\.col : 0xffffff\)\.multiplyScalar\(op\); _sim\.setColorAt\(_sn, col4\); _sn\+\+;/.test(SARC) && /if \(_sim\.count !== _sn\) _sim\.count = _sn;/.test(SARC));
  ok('속도선 바이옴 색 갱신 — 재질 대신 디스크립터 col(재질 공유 1개)', /R\.speedLines\.forEach\(d => \{ d\.col = \(d\.baseCol != null \? d\.baseCol : bm\.edge\); \}\);/.test(SARC) && !/m\.material\.opacity = inten/.test(SARC));
  ok('발밑 금색 링 폐지 — rushOdAura 가 비가산 접지 그림자(CircleGeometry 0.92 · 0x1a1208 · opacity 0.2)로 교체', /new THREE\.CircleGeometry\(0\.92, 28\), new THREE\.MeshBasicMaterial\(\{ color: 0x1a1208, transparent: true, opacity: 0\.2, depthWrite: false, toneMapped: false \}\)/.test(SARC) && !/TorusGeometry\(1\.01, 0\.11, 6, 40\)/.test(SARC));
  ok('발밑 그림자 — OVERDRIVE 중에만 은은하게(0.16 ± 0.05) · 회전/강한 펄스 0', /_oa\.position\.set\(R\.squadX \|\| 0, 0\.035, 0\.72\); const _s = 1 \+ 0\.04 \* Math\.sin\(t \* 11\); _oa\.scale\.setScalar\(_s\); _oa\.material\.opacity = 0\.16 \+ 0\.05 \* Math\.sin\(t \* 13\);/.test(SARC));
  ok('리더 발밑 링 — 여전히 항상 숨김(v146 계약 유지)', /if \(R\.leaderRing\) \{ R\.leaderRing\.visible = false; \}/.test(SARC));
}

/* ================================================================ [5] 무기 투사체 · OVERDRIVE 줄 */
section('[5] 무기 투사체 시인성(44671) — +40~45% · 무기별 색/형태 · OVERDRIVE 가장자리 12%');
{
  ok('크기 상수 — PROJ_GAIN 1.40 · TWIN_GAIN 1.45 · 단검 시안 0x38bdf8 + 은백 0xe8f4ff', num(SARC, 'RUSH_V179_PROJ_GAIN') === 1.4 && num(SARC, 'RUSH_V179_TWIN_GAIN') === 1.45 && /const RUSH_V179_COL_DAGGER = 0x38bdf8;/.test(SARC) && /const RUSH_V179_COL_DAGGER_HI = 0xe8f4ff;/.test(SARC));
  const gsOf = (re) => { const m = re.exec(SARC); return m ? +m[1] : NaN; };
  const gDag = gsOf(/gs = ([0-9.]+) \+ 0\.20 \* Math\.min\(1\.7, sk\); syK = 0\.92; gz = 0\.86;/);
  const gFlame = gsOf(/gs = ([0-9.]+) \+ 0\.30 \* Math\.min\(1\.7, sk\); gz = 1\.40;/);
  const gHoly = gsOf(/gs = ([0-9.]+) \+ 0\.30 \* Math\.min\(1\.7, sk\); syK = 1\.06; gz = 1\.55;/);
  const gAxe = gsOf(/gs = ([0-9.]+) \+ 0\.22 \* Math\.min\(1\.7, sk\); gz = 1\.35;/);
  const gDef = gsOf(/else \{ gs = ([0-9.]+) \+ 0\.22 \* Math\.min\(1\.7, sk\); roll = _jit \* 0\.20 \+ 0\.10; \}/);
  const gTwin = gsOf(/const tq = \(([0-9.]+) \+ 0\.14 \* Math\.min\(1\.7, sk\)\) \* _ageP;/);
  ok('단검 1.70→' + gDag + ' (×' + (gDag / 1.70).toFixed(2) + ') · 화염 1.86→' + gFlame + ' (×' + (gFlame / 1.86).toFixed(2) + ') · 성검 1.98→' + gHoly + ' (×' + (gHoly / 1.98).toFixed(2) + ')',
    near(gDag / 1.70, 1.40, 0.01) && near(gFlame / 1.86, 1.40, 0.01) && near(gHoly / 1.98, 1.40, 0.01));
  ok('쌍검 1.22→' + gTwin + ' (×' + (gTwin / 1.22).toFixed(2) + ') · 도끼 1.50→' + gAxe + ' · 기본 1.45→' + gDef,
    near(gTwin / 1.22, 1.45, 0.01) && near(gAxe / 1.50, 1.40, 0.01) && near(gDef / 1.45, 1.40, 0.01));
  ok('쌍검 X자 두께 0.78→1.02 (×1.31) · 좌우 ±0.23m · 0.26m 뒤 · 기울기 ±0.52 유지', /s4\.set\(tq, tq, 1\.02\); e4\.set\(0, 0, _jit \* 0\.20 \+ 0\.52\)/.test(SARC) && /s4\.set\(tq, tq, 1\.02\); e4\.set\(0, Math\.PI, _jit \* 0\.20 - 0\.52\)/.test(SARC));
  ok('단검 — 시안 본체 + 은백 잔상(0xe8f4ff × 0.88) · age 로 회전(표창/단검 검기)', /col4\.setHex\(isDag \? 0xe8f4ff : cHex\); col4\.multiplyScalar\(isDag \? 0\.88 : 0\.55\);/.test(SARC) && /roll = _jit \* 0\.10 - 0\.05 \+ \(b\.age != null \? b\.age \* 9\.0 : 0\);/.test(SARC));
  ok('레이저 — 두툼한 시안 빔(두께 0.52→0.74 +42% · 길이 3.3→4.0) 색 0x38bdf8 유지', /cHex = 0x38bdf8; s4\.set\(gp \* 0\.74, gp \* 0\.74, gp \* 4\.0\)/.test(SARC) && near(0.74 / 0.52, 1.42, 0.02));
  ok('산탄/연사(총알) — 굵은 황금 트레이서(0.86→1.20 +40% · 길이 1.75→2.45) 0xffe9a8 유지', /if \(isShot\) \{ cHex = 0xffe9a8; s4\.set\(gp \* 1\.20, gp \* 1\.20, 2\.45 \* _ageP\)/.test(SARC));
  ok('일반 탄 — gp×1.40 · 길이 (1.47+0.87×sk) · 화살 +30% · 번개/오브 굵기 +30~35%', /s4\.set\(gp \* 1\.40, gp \* 1\.40, \(1\.47 \+ 0\.87 \* sk\) \* _ageP\)/.test(SARC) && /const gp = \(1\.35 \+ 0\.21 \* Math\.min\(1\.7, sk\)\) \* _ageP;/.test(SARC) && /s4\.set\(gp \* 1\.30, gp \* 1\.30, gp \* 1\.95\)/.test(SARC) && /s4\.set\(gp \* 1\.35, gp \* 1\.35, gp \* 1\.55\)/.test(SARC));
  /* 채도·명도 대비 — 흙다리(밝은 사암 #c9b591·#f5ecd8) 위에서 묻히지 않는 진한 색 */
  const hsv = (h) => { const r = ((h >> 16) & 255) / 255, g = ((h >> 8) & 255) / 255, b = (h & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const d = mx - mn; const s = mx === 0 ? 0 : d / mx; return { s: s, v: mx }; };
  const cols = { '단검 시안': 0x38bdf8, '단검 은백': 0xe8f4ff, '쌍검 시안': 0x63e2ff, '쌍검 골드': 0xffd27a, '화염 오렌지': 0xff7a2a, '성검 골드': 0xffd45a, '산탄 골드': 0xffe9a8, '화살 시안': 0x36ffc4 };
  const weak = Object.keys(cols).filter((k) => { const c = hsv(cols[k]); return !(c.v >= 0.86 && (c.s >= 0.2 || k === '단검 은백')); });
  ok('투사체 색 8종 — 명도 V≥0.86 · 채도(은백 제외) S≥0.20 (구: 흐린 흰 점 → 진한 색)', weak.length === 0, weak);
  ok('화염 코어 펄스 — 시인성용 파동(roll/gs/gz) 유지', /if \(isFlame\) \{ const wv = Math\.sin\(t \* 20 \+ i \* 1\.3\); roll \+= wv \* 0\.10; gz \+= 0\.10 \* wv; gs \*= 1 \+ 0\.045 \* wv; \}/.test(SARC));

  /* OVERDRIVE 세로줄 — 중앙 무침범 */
  const cssLine = (SARC.split('\n').filter((l) => l.indexOf('html body #rushOdSpeed{') >= 0)[0] || '');
  ok('OVERDRIVE 줄 — 두께 0.45°→0.28°(2.86~3.14°) · 알파 .9→.5', /rgba\(255,255,255,0\) 2\.86deg, rgba\(255,246,208,\.5\) 3\.0deg, rgba\(255,255,255,0\) 3\.14deg/.test(cssLine));
  ok('OVERDRIVE 마스크 — 44%→74% 부터만 보임(가장자리 12% 밴드) · ellipse 62% 58% 계약 유지', /radial-gradient\(ellipse 62% 58% at 50% 56%, rgba\(0,0,0,0\) 74%, rgba\(0,0,0,\.45\) 88%, rgba\(0,0,0,\.9\) 100%\)/.test(cssLine));
  ok('OVERDRIVE opacity 식 유지(odCam × 0.42 펄스) · blur 0 유지', /const _odOp = \(R\.odCam \|\| 0\) \* \(0\.42 \+ 0\.10 \* Math\.sin\(t \* 16\)\);/.test(SARC) && /filter:blur\(0\);/.test(cssLine));
}

/* ================================================================ [6] GC 0 · blur 0 · 드로우콜 */
section('[6] GC 0 · 드로우콜 0 추가 · blur( 신규 0');
{
  const r0 = SARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 렌더');
  const r1 = SARC.indexOf('  /* v120(#59502): 피격 스파크 갱신', r0);
  ok('투사체 렌더 블록 — 매 프레임 new THREE.* 0', r0 > 0 && r1 > r0 && (SARC.slice(r0, r1).match(/new THREE\./g) || []).length === 0);
  ok('투사체 풀 — 4계열 InstancedMesh 그대로(드로우콜 추가 0) · 상한 RUSH_V171_PROJ_CAP 96', /var pools = \{\}; var fams = \['slash', 'arrow', 'orb', 'bullet'\];/.test(SARC) && /var mesh = new THREE\.InstancedMesh\(geo, pmat, RUSH_V171_PROJ_CAP\);/.test(SARC) && /const RUSH_V171_PROJ_CAP = 96;/.test(SARC));
  ok('updateRush · updateSurvival 본문 — new THREE.* 0 유지', (() => {
    const cut = (a, b) => { const i = SARC.indexOf(a), j = SARC.indexOf(b, i); return SARC.slice(i, j); };
    return (cut('function updateRush(dt, input){', 'function pdPlacedPets(').match(/new THREE\./g) || []).length === 0 &&
      (cut('function updateSurvival(dt, input){', 'function svUpdateModels(').match(/new THREE\./g) || []).length === 0;
  })());
  ok('blur( 줄 수 — 기존 3줄 그대로(신규 0 · 본게임 0)', (SARC.split('\n').filter((l) => l.indexOf('blur(') >= 0).length === 3) && !/blur\(/.test(SWD));
  ok('v175 GLSL 검기 VFX 계약 유지 — edge/fade/Fresnel/mix(rim,core) 문자열 그대로', /float edge = sin\(vUv\.y \* 3\.14159265\);/.test(SARC) && /vec3 rim = vCol \* 0\.95;/.test(SARC) && /vec3 core = mix\(vCol, vec3\(1\.0\), 0\.80\);/.test(SARC));
  ok('shadowMap 켜는 코드 — 아케이드에서 매 프레임 autoUpdate 재활성 0 · lowspec 가드 위임 유지', /pf\.applyArcadeShadow\(rr, quality, \{ mobile: !!\(W && W\.isMobile\) \}\)/.test(SARC));
}

console.log('\n============================================================');
console.log('  v179-all-perf — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
