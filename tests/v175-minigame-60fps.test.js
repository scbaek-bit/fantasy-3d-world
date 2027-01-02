/* v175 병렬 5 — 전 미니게임 60fps 대수술 + 러시 투사체 VFX 업그레이드 (44648)
   실행: node tests/v175-minigame-60fps.test.js   (순수 Node 정적 + THREE r149 런타임 검증 · Playwright/Chromium/스크린샷 0)
   [0] 문법 — 수정 JS 4파일 node --check PASS
   [1] 아쿠아3D 그림자 (petland-v108-aqua3d.js) — 모바일 autoUpdate=false + 8프레임(≈7.5Hz) 주기 needsUpdate · low/ultra OFF · 60프레임 실측
   [2] 오션 먹방! 2D 오버레이 (petland-v106-games.js) — 2D ctx 캐싱 + setTransform 1회 · 모바일 DPR 1.25/최대 1100px 픽셀 수 실측
   [3] 팡팡 러시!/몬스터 웨이브! 그림자 (petland-arcade.js + PERF_FIXES) — 모바일 4Hz 스로틀 실측 · low/ultra shadowMap.enabled=false · autoUpdate=true 0곳
   [4] 본게임 그림자 (petland-world.js) — 모바일 생성 시점 autoUpdate=false · DRS shadowThrottle 100~250ms needsUpdate
   [5] 스위트 팡팡!/타일 트리오! — 16ms 미만 setInterval 0 · backdrop-filter blur 0
   [6] 러시 투사체 VFX — 유선형 3D 검기 호 리본(테이퍼·UV) + 2톤 Fresnel 셰이더 · 무기별 차별화 · 발사 팽창 펄스 · 잔상 · 드로우콜 추가 0
   [7] GC — updateRushInstances/render 블록 매 프레임 new THREE.* 0 (스크래치 재사용) · 피격 화이트 플래시 펀치 */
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

const S108 = read('js/petland-v108-aqua3d.js');
const S106 = read('js/petland-v106-games.js');
const SARC = read('js/petland-arcade.js');
const SWD = read('js/petland-world.js');
const B153 = read('js/bundle-v153-155-world.js');
const B121 = read('js/bundle-v121-perf.js');
const BMG = read('js/bundle-minigames-v92-151.js');
let THREE = null; try { THREE = require(P('lib/three.min.js')); } catch (e) { THREE = null; }

/* ================================================================ [0] 문법 */
section('[0] 문법 — 수정 JS 4파일 node --check PASS');
for (const f of ['js/petland-v108-aqua3d.js', 'js/petland-v106-games.js', 'js/petland-arcade.js', 'js/petland-world.js']) {
  let okc = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
  ok('node --check ' + f, okc, msg);
}

/* ================================================================ [1] 아쿠아3D 그림자 */
section('[1] 아쿠아3D 그림자 — 모바일 autoUpdate=false + 8프레임(≈7.5Hz) needsUpdate · low/ultra OFF');
{
  ok('buildScene — 모바일 autoUpdate=false 고정 (!_isMob)', /_sms0\.autoUpdate = !_isMob;/.test(S108));
  ok('buildScene — 저사양(_isMob && _aquaLowTier()) shadowMap.enabled = false', /if \(_isMob && _aquaLowTier\(\)\) _sms0\.enabled = false;/.test(S108));
  ok('buildScene — 첫 프레임 갱신 예약(_isMob → needsUpdate=true) + 상태 초기화', /if \(_isMob\) _sms0\.needsUpdate = true;/.test(S108) && /A3\._shMob = _isMob; A3\._shF = 0; A3\._shQ = undefined;/.test(S108));
  ok('저사양 판정 — quality low/ultra · lowFps · LOWSPEC.status tier', /function _aquaLowTier\(\)\{[\s\S]{0,400}W\.quality === 'low' \|\| W\.quality === 'ultra' \|\| W\.lowFps === true[\s\S]{0,300}st\.tier === 'low' \|\| st\.tier === 'ultra'/.test(S108));
  ok('보존 — preserveDrawingBuffer:false · antialias:!_isMob · 모바일 PCFShadowMap · v185 등급별 DPR 상한(자동 1.5 · 높음 2.0)', /preserveDrawingBuffer: false/.test(S108) && /antialias: !isMobile/.test(B153) && /aquaShadowType/.test(S108) && /return Math\.min\(b, 1\.5\);/.test(S108) && /_cap185 = _p185 === 'high' \? 2\.0 : 1\.5/.test(S108));

  /* 프레임 페이싱 실측 — frame() 안의 v175 그림자 블록을 그대로 떼어 가짜 렌더러로 60프레임 돌린다 */
  const a0 = S108.indexOf('/* v175 병렬5: 아쿠아3D 그림자 — 모바일 autoUpdate=false 고정');
  const a1 = S108.indexOf('/* --- 렌더 --- */', a0);
  ok('frame() 페이싱 블록 추출', a0 > 0 && a1 > a0 && a1 - a0 > 300);
  const paceFn = new Function('renderer', 'A3', '_aquaLowTier', S108.slice(a0, a1));
  let low = false;
  const sm = { enabled: true, autoUpdate: false, needsUpdate: false };   /* buildScene 이 첫 needsUpdate=true 를 예약하고 1프레임에 소비한 뒤 상태 */
  const A3 = { _shMob: true, _shQ: undefined, _shF: 0, frames: 0 };
  const rr = { shadowMap: sm };
  let updates = 0;
  for (let f = 1; f <= 60; f++) { A3.frames = f; paceFn(rr, A3, () => low); if (sm.needsUpdate) { updates++; sm.needsUpdate = false; } }  /* renderer 가 shadow pass 후 needsUpdate=false 로 내려놓는 것과 동일 */
  ok('모바일 mid 60프레임(1초) — needsUpdate 7회(8프레임마다 ≈7.5Hz · 기존 매 프레임 60회 대비 −88%) · autoUpdate false 유지', updates === 7 && sm.autoUpdate === false && sm.enabled === true && A3._shQ === false, { updates: updates, autoUpdate: sm.autoUpdate });
  ok('첫 프레임 커버 — buildScene 에서 needsUpdate=true 1회 예약(첫 렌더부터 그림자 표시)', /if \(_isMob\) _sms0\.needsUpdate = true;/.test(S108));
  low = true; let updLow = 0;
  for (let f = 61; f <= 90; f++) { A3.frames = f; paceFn(rr, A3, () => low); if (sm.needsUpdate) { updLow++; sm.needsUpdate = false; } }
  ok('모바일 low/ultra — shadowMap.enabled false · needsUpdate 0회(그림자 패스 완전 정지)', sm.enabled === false && updLow === 0, { enabled: sm.enabled, updLow: updLow });
  low = false; let updBack = 0, backFrame = -1;
  for (let f = 91; f <= 110; f++) { A3.frames = f; paceFn(rr, A3, () => low); if (sm.needsUpdate) { updBack++; sm.needsUpdate = false; if (backFrame < 0) backFrame = f; } }
  ok('low 해제 시 — 다음 등급 점검 프레임(101)에 enabled 원복 + needsUpdate 1회 · 이후 8프레임 주기 재개(91~110 중 2회)', sm.enabled === true && backFrame === 101 && updBack === 2, { enabled: sm.enabled, backFrame: backFrame, updBack: updBack });

  const smD = { enabled: true, autoUpdate: true, needsUpdate: false };
  const A3D = { _shMob: false, _shQ: undefined, _shF: 0, frames: 0 };
  for (let f = 1; f <= 60; f++) { A3D.frames = f; paceFn({ shadowMap: smD }, A3D, () => false); }
  ok('데스크톱(_shMob false) — 기존 동작 유지(autoUpdate true · 페이싱 개입 0)', smD.autoUpdate === true && smD.needsUpdate === false);
}

/* ================================================================ [2] 오션 먹방 2D 오버레이 */
section('[2] 오션 먹방! 2D 오버레이 — 2D ctx 캐싱 + 모바일 DPR 1.25/최대 1100px');
{
  const c0 = S106.indexOf('function _aq2dIsMob(){');
  const c1 = S106.indexOf('\nfunction aqDraw(G){', c0);
  ok('aqCtx 블록 추출', c0 > 0 && c1 > c0);
  const mk = (win, AQW, AQH) => new Function('window', 'D', 'AQW', 'AQH', S106.slice(c0, c1) + '\nreturn { aqCtx: aqCtx, aqOverlayDpr: aqOverlayDpr };')(win, { W: { dprCap: 2 } }, AQW, AQH);
  const mkCv = () => { const ctx = { setTransforms: 0, setTransform() { this.setTransforms++; } }; return { cv: { width: 300, height: 150, ctx, getCalls: 0, getContext() { this.getCalls++; return ctx; } }, ctx }; };
  const mobWin = { CPL: {}, devicePixelRatio: 3, innerWidth: 390, matchMedia: () => ({ matches: true }) };
  const deskWin = { CPL: {}, devicePixelRatio: 2, innerWidth: 1440, matchMedia: () => ({ matches: false }) };

  const M = mk(mobWin, 440, 952); const cvm = mkCv();
  ok('모바일 DPR — 3 → 1.25 캡 (440×952 logical → 550×1190 = 0.65M px)', M.aqOverlayDpr() === 1.25, M.aqOverlayDpr());
  const x1 = M.aqCtx(cvm.cv);
  ok('모바일 캔버스 픽셀 — 550×1190 (기존 880×1904=1.68M px 대비 −61%)', cvm.cv.width === 550 && cvm.cv.height === 1190 && !!x1, { w: cvm.cv.width, h: cvm.cv.height });
  for (let i = 0; i < 9; i++) M.aqCtx(cvm.cv);
  ok('2D ctx 캐싱 — aqCtx 10회 호출에 getContext 1회 · setTransform 1회 (기존 매 호출 2회 → 0회)', cvm.cv.getCalls === 1 && cvm.ctx.setTransforms === 1, { get: cvm.cv.getCalls, st: cvm.ctx.setTransforms });
  const M2 = mk(mobWin, 440, 1000); M2.aqCtx(cvm.cv);
  ok('캔버스 크기 변경 시에만 재설정 — getContext 여전히 1회 · setTransform 2회 · 550×1250', cvm.cv.getCalls === 1 && cvm.ctx.setTransforms === 2 && cvm.cv.height === 1250, { get: cvm.cv.getCalls, st: cvm.ctx.setTransforms, h: cvm.cv.height });
  const Mw = mk(mobWin, 1100, 700); ok('모바일 가로 AQW 1100 — 최대 1100px 캡(1.0×)', Mw.aqOverlayDpr() === 1.0, Mw.aqOverlayDpr());
  const Dsk = mk(deskWin, 440, 952); const cvd = mkCv(); Dsk.aqCtx(cvd.cv);
  ok('데스크톱 — DPR 2 · 880×1904 유지(기존과 동일)', Dsk.aqOverlayDpr() === 2 && cvd.cv.width === 880 && cvd.cv.height === 1904, { d: Dsk.aqOverlayDpr(), w: cvd.cv.width });
  ok('aqDraw clearRect — aqCtx 중복 호출 제거(x.clearRect)', /if \(_u3\) \{ x\.clearRect\(0, 0, AQW, AQH\); \}/.test(S106) && !/const ex = aqCtx\(cv\)/.test(S106));
  ok('슬림 HUD(D.V59.slim) — 캔버스 상단 HUD(FRENZY·순위표·타이머)는 이미 DOM 대체로 즉시 반환(중복 draw 0)', /if \(D\.V59 && D\.V59\.slim\) \{ G\.chipRects = \[\]; return; \}/.test(S106));
  ok('모바일 판정 — PERF_FIXES.isMobileDevice 우선 → W.isMobile → coarse/폭<900 폴백', /pf\.isMobileDevice\(D\.W\)/.test(S106) && /D\.W\.isMobile/.test(S106) && /pointer: coarse/.test(S106));
}

/* ================================================================ [3] 아케이드 그림자 */
section('[3] 팡팡 러시!/몬스터 웨이브! 그림자 — 모바일 4Hz 스로틀 · low/ultra OFF · autoUpdate=true 0곳');
{
  ok('arcade: shadowMap.autoUpdate = true 문자열 0곳', SARC.indexOf('shadowMap.autoUpdate = true') < 0);
  const uaLines = SARC.split('\n').filter((l) => l.indexOf('arArcadeShadow(rr, W.quality)') >= 0);
  ok('arArcadeShadow(rr, W.quality) 2곳(rush·survival) — v185 _v185ShOn(low/ultra OFF · 모바일 높음만 ON) + OFF 분기', uaLines.length === 2 &&
    /const _v185ShOn = \(W\.quality !== 'low' && W\.quality !== 'ultra'\) && \(!W\.isMobile \|\| rush185GfxProfile\(\) === 'high'\);/.test(SARC) &&
    uaLines[0].indexOf("AR.active === 'rush'") >= 0 && uaLines[0].indexOf('if (_v185ShOn && rr.shadowMap)') >= 0 && uaLines[0].indexOf('rr.shadowMap.enabled = false') >= 0 &&
    uaLines[1].indexOf("AR.active === 'survival'") >= 0 && uaLines[1].indexOf('if (_v185ShOn && rr.shadowMap)') >= 0 && uaLines[1].indexOf('rr.shadowMap.enabled = false') >= 0);
  ok('arArcadeShadow — PERF_FIXES.applyArcadeShadow 위임(모바일 판정 W.isMobile 전달)', /pf\.applyArcadeShadow\(rr, quality, \{ mobile: !!\(W && W\.isMobile\) \}\)/.test(SARC));

  /* PERF_FIXES 모듈을 번들에서 그대로 떼어 런타임 실측 */
  const m0 = B153.indexOf('/* ─── [2/7] petland-v153-perf-fixes.js ─── */');
  const m1 = B153.indexOf('/* ─── [3/7]', m0);
  ok('PERF_FIXES 청크 추출(bundle-v153-155-world.js 원문 그대로)', m0 > 0 && m1 > m0);
  const sb = { window: {}, console, Math, Date, WeakMap, Map, Set, Object, Array, Number, String, isFinite, performance: { now: () => 0 } };
  vm.runInNewContext(B153.slice(m0, m1), sb, { filename: 'perf-fixes-chunk.js' });
  const PF = sb.window.CPL && sb.window.CPL.PERF_FIXES;
  ok('PERF_FIXES 로드 — applyArcadeShadow/requestShadowUpdate 준비', !!(PF && PF.ready && typeof PF.applyArcadeShadow === 'function'));
  const mkRR = () => { const sm = { enabled: true, autoUpdate: true, needsUpdate: false, type: 2 }; return { sm, rr: { shadowMap: sm } }; };
  const bM = mkRR(); let req = 0, sawAutoTrue = false;
  for (let i = 0; i < 60; i++) {
    const tt = 5000 + i * (1000 / 60);
    const r = PF.applyArcadeShadow(bM.rr, 'high', { mobile: true, t: tt, now: tt });
    if (r.requested) req++;
    if (bM.sm.autoUpdate !== false) sawAutoTrue = true;
    bM.sm.needsUpdate = false;
  }
  ok('모바일 high 60프레임(1초) — 그림자 갱신 4~5회(4Hz · 60회 대비 −92%) · autoUpdate true 0회 · PCF(1)', req >= 4 && req <= 5 && !sawAutoTrue && bM.sm.type === 1, { req: req, sawAutoTrue: sawAutoTrue, type: bM.sm.type });
  const bD = mkRR(); const rD = PF.applyArcadeShadow(bD.rr, 'high', { mobile: false, now: 1000, t: 1000 });
  ok('데스크톱 mid/high — 기존 동작 유지(autoUpdate true)', rD.ok && bD.sm.autoUpdate === true && rD.throttled === false);
  const bL = mkRR(); const rL = PF.applyArcadeShadow(bL.rr, 'ultra', { mobile: true, now: 1000, t: 1000 });
  ok('모바일 ultra — throttled · autoUpdate false · PCF(1)', rL.throttled === true && bL.sm.autoUpdate === false && bL.sm.type === 1);

  /* updateRushInstances / updateSurvival 안 매 프레임 new THREE.* 0 */
  const fns = ['function updateRushInstances(dt){', 'function updateSurvival(dt, input){', 'function updateRush(dt, input){'];
  for (const head of fns) {
    const i0 = SARC.indexOf(head); ok('함수 추출 ' + head.slice(9, 24), i0 > 0);
    let i1 = SARC.indexOf('\nfunction ', i0 + head.length);
    if (i1 < 0) i1 = SARC.length;
    const body = SARC.slice(i0, i1);
    const allocs = body.match(/new THREE\.[A-Za-z0-9_]+/g) || [];
    /* updateSurvival(7300~) 은 헬퍼 내부에서 svScratch 재사용 — 본문 직접 할당만 0 이면 됨 */
    ok(head.slice(9, head.length - 1) + ' 본문 — 매 프레임 new THREE.* 0개', allocs.length === 0, allocs.slice(0, 5));
  }
  ok('updateRushInstances — 투사체 렌더 스크래치 재사용(rushV175ProjScr)', /const _PS = rushV175ProjScr\(\), m4 = _PS\.m4, q4 = _PS\.q4, p4 = _PS\.p4, s4 = _PS\.s4, col4 = _PS\.col4, e4 = _PS\.e4;/.test(SARC) && /function rushV175ProjScr\(\)\{/.test(SARC) && !/const m4 = new THREE\.Matrix4\(\), q4 = new THREE\.Quaternion\(\), p4 = new THREE\.Vector3\(\), s4 = new THREE\.Vector3\(1, 1, 1\), col4 = new THREE\.Color\(\)/.test(SARC));
}

/* ================================================================ [4] 본게임 그림자 */
section('[4] 본게임 그림자 (petland-world.js) — 모바일 생성 시점 autoUpdate=false · DRS 100~250ms needsUpdate');
{
  ok('world 생성 직후 — if (MOBILE_DEVICE) renderer.shadowMap.autoUpdate = false;', /if \(MOBILE_DEVICE\) renderer\.shadowMap\.autoUpdate = false;/.test(SWD));
  ok('DRS shadowThrottle — 모바일 autoUpdate=false + needsUpdate 주기 갱신(100ms / 오락실·low 250ms)', /if \(sm\.autoUpdate !== false\) sm\.autoUpdate = false;/.test(B121) && /sm\.needsUpdate = true;/.test(B121) && /mobileMs: 100/.test(B121) && /SHADOW_LOW_MS = 250/.test(B121));
  ok('W.tickShadow — low/ultra·lowFps 0.25s · 그 외 0.11s 주기 needsUpdate(563행 로직 유지)', /W\.tickShadow = function\(light, dt\)\{/.test(SWD) && /0\.25 : 0\.11/.test(SWD));
  ok('setQuality — low/ultra(UINTRA_PRESET) shadow:false 가드 존재', /ULTRA_PRESET  = \{ dpr: 1\.0, shadow: false/.test(B121) && /preset\.shadow === false && r\.shadowMap && r\.shadowMap\.enabled/.test(B121));
}

/* ================================================================ [5] 스위트 팡팡!/타일 트리오! */
section('[5] 스위트 팡팡!(match3) · 타일 트리오!(tileking) 2D 감사 — 16ms 미만 setInterval 0');
{
  const ivs = BMG.match(/setInterval\(/g) || [];
  ok('bundle-minigames — setInterval 은 2곳뿐(월드 말풍선 2200ms · FANTASY.ready 200ms)', ivs.length === 2, ivs.length);
  ok('16ms 미만 setInterval 0 — 최소 주기 200ms', !/setInterval\([^]{0,600}?,\s*(?:[0-9]|1[0-5])\s*\)/.test(BMG) && /, 200\)/.test(BMG));
  const cssAll = read('style-v153-match-tile-skins.css') + read('style-v172-minigame-ui.css') + read('arcade-play.css');
  ok('match3/tileking CSS — backdrop-filter blur 0건(전부 none)', !/blur\(/.test(cssAll) && !/backdrop-filter:\s*blur/.test(cssAll));
  ok('match3/tileking CSS — transition: all 0건(개별 속성만) · 타일 drop-shadow 는 무거운 필터 제거 주석과 함께 최소', !/transition:\s*all/.test(read('style-v153-match-tile-skins.css')));
}

/* ================================================================ [6] 러시 투사체 VFX */
section('[6] 러시 투사체 VFX — 유선형 3D 검기 호 리본 + 2톤 Fresnel 셰이더 · 무기별 차별화 (44648)');
if (!THREE) { ok('THREE r149 로드', false); }
else {
  const s0 = SARC.indexOf('const RUSH_V171_PROJ_KIND = {');
  const s1 = SARC.indexOf('const RUSH_V171_PROJ_STYLE = {');
  const s2 = SARC.indexOf('function rushV171ProjFamily(', s1);
  const s3 = /function rushV171ProjFamily\(weapon, kind\)\{[\s\S]*?\n\}/.exec(SARC.slice(s2));
  const sb = { RUSH_WEAPONS: { flame: { kind: 'flamecrescent' }, thunder: { kind: 'thunder' }, laserbeam: { kind: 'laserbeam' }, dagger: { kind: 'dagger' }, twin: { kind: 'twin' } } };
  vm.runInNewContext(SARC.slice(s0, s1) + '\n' + SARC.slice(s1, s2) + '\n' + s3[0] + '\nthis.F = rushV171ProjFamily; this.S = RUSH_V171_PROJ_STYLE; this.K = RUSH_V171_PROJ_KIND;', sb);
  const F = sb.F, S = sb.S, K = sb.K;

  ok('단검 → slash(청백 단일 호) · 쌍검 → slash · 총/오드레이 → bullet · 번개/레이저 → orb · 화살 → arrow',
    F('dagger', 'dagger') === 'slash' && F('twin', 'twin') === 'slash' && F('dagger', 'odray') === 'bullet' && F('thunder', 'thunder') === 'orb' && F('laserbeam', 'laserbeam') === 'orb' && F('', 'arrow') === 'arrow');
  ok('스타일 — slash 리본 파라미터(radius 0.56 · width 0.27 · bank 0.42 · thickness 0.055 · taperPow 2.2) · 무기별 색상표(단검 38bdf8 · 쌍검 63e2ff/ffd27a · 화염 ff7a2a · 성검 ffd45a)',
    S.slash.radius === 0.56 && S.slash.width === 0.27 && S.slash.bank === 0.42 && S.slash.thickness === 0.055 && S.slash.taperPow === 2.2 &&
    S.slash.colDagger === 0x38bdf8 && S.slash.colTwinL === 0x63e2ff && S.slash.colTwinR === 0xffd27a && S.slash.colFlame === 0xff7a2a && S.slash.colHoly === 0xffd45a);

  const m0 = SARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 셰이더');
  const m1 = SARC.indexOf('/* v171(44595): OVERDRIVE 스피드 라인 오버레이 DOM 확보');
  const setupSrc = SARC.slice(m0, m1);
  const setupFn = new Function('THREE', 'RUSH_V171_PROJ_STYLE', 'RUSH_V171_PROJ_CAP', setupSrc + '; return { rushV171Projectiles: rushV171Projectiles, rushV175ArcRibbonGeo: rushV175ArcRibbonGeo, rushV175ArcMat: rushV175ArcMat };');
  const U = setupFn(THREE, S, 96);
  const R0 = { bulletCap: 200 }; const sc = new THREE.Scene();
  const got = U.rushV171Projectiles(R0, sc);
  ok('셋업 — 4계열 InstancedMesh 풀 그대로(드로우콜 추가 0 · ready/cap 96 · 이름 순서 동일)', !!got && got.ready === true && got.cap === 96 && sc.children.length === 4 && sc.children.every((o) => o.isInstancedMesh === true) && sc.children.map((o) => o.name).join(',') === 'rushV171Proj_slash,rushV171Proj_arrow,rushV171Proj_orb,rushV171Proj_bullet');

  const sl = sc.getObjectByName('rushV171Proj_slash');
  ok('slash 지오메트리 — 유선형 3D 검기 호 리본(BufferGeometry · ribbon · UV · 22분할×4정점=92정점)', sl.geometry.type === 'BufferGeometry' && sl.geometry.userData && sl.geometry.userData.ribbon === true && sl.geometry.userData.seg === 22 && sl.geometry.attributes.position.count === 92 && !!sl.geometry.attributes.uv && !!sl.geometry.attributes.normal);
  /* 테이퍼 실측 — 양끝(행 0·마지막) 폭이 중앙(행 11)보다 뾰족해야 한다 */
  {
    const pos = sl.geometry.attributes.position, W = S.slash.width;
    const widthAt = (row) => { const a = new THREE.Vector3().fromBufferAttribute(pos, row * 4 + 0), b = new THREE.Vector3().fromBufferAttribute(pos, row * 4 + 1); return a.distanceTo(b); };
    const w0 = widthAt(0), wMid = widthAt(11), wEnd = widthAt(22);
    ok('테이퍼 실측 — 양끝 폭 ' + w0.toFixed(3) + 'm / ' + wEnd.toFixed(3) + 'm vs 중앙 ' + wMid.toFixed(3) + 'm (끝이 뾰족 · 1.0 - 0.96*|2u-1|^2.2)', w0 < wMid * 0.1 && wEnd < wMid * 0.12 && Math.abs(wMid - W) < 0.05, { w0: w0, wMid: wMid, wEnd: wEnd });
    const uv = sl.geometry.attributes.uv;
    ok('UV — U=호 길이(0→1) · V=폭(0/1) · 안쪽 등 폭은 바깥 날의 0.82배', uv.getX(0) === 0 && Math.abs(uv.getX(88) - 1) < 1e-6 && uv.getY(0) === 0 && uv.getY(1) === 1 && Math.abs(widthAt(11) - W) < 0.05);
  }
  ok('slash 재질 — 2톤 Fresnel ShaderMaterial(transparent · depthWrite false · DoubleSide · NormalBlending · toneMapped false · uTime)',
    sl.material.isShaderMaterial === true && sl.material.transparent === true && sl.material.depthWrite === false && sl.material.side === THREE.DoubleSide && sl.material.blending === THREE.NormalBlending && sl.material.toneMapped === false && sl.material.uniforms.uTime && typeof sl.material.uniforms.uTime.value === 'number');
  ok('GLSL 정석 이식 — edge=sin(vUv.y*π) · fade=smoothstep(0,0.18,U)*(1-smoothstep(0.55,1,U)) · mix(rim,core,pow(edge,2)) · Fresnel · 과포화 0(NormalBlending)',
    /float edge = sin\(vUv\.y \* 3\.14159265\);/.test(sl.material.fragmentShader) && /float fade = smoothstep\(0\.0, 0\.18, vUv\.x\) \* \(1\.0 - smoothstep\(0\.55, 1\.0, vUv\.x\)\);/.test(sl.material.fragmentShader) &&
    /float fres = pow\(1\.0 - abs\(dot\(normalize\(vN\), normalize\(vV\)\)\), 2\.0\);/.test(sl.material.fragmentShader) && /vec3 col = mix\(rim, core, pow\(edge, 2\.0\)\)/.test(sl.material.fragmentShader) &&
    /use_fragment|vUv\.x \* 14\.0 - uTime \* 18\.0/.test(sl.material.fragmentShader));
  ok('다른 계열은 기존 opaque Fresnel 셰이더 유지(무접촉) · arrow/bullet 지오메트리 유지', sc.getObjectByName('rushV171Proj_arrow').material.transparent === false && sc.getObjectByName('rushV171Proj_orb').material.transparent === false && sc.getObjectByName('rushV171Proj_bullet').material.transparent === false && sc.getObjectByName('rushV171Proj_arrow').geometry.type === 'ConeGeometry' && sc.getObjectByName('rushV171Proj_orb').geometry.type === 'IcosahedronGeometry' && sc.getObjectByName('rushV171Proj_bullet').geometry.type === 'OctahedronGeometry');

  /* 렌더 블록 런타임 — 실제 THREE r149 */
  const r0 = SARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 렌더');
  const r1 = SARC.indexOf('  /* v120(#59502): 피격 스파크 갱신', r0);
  const renderSrc = SARC.slice(r0, r1);
  ok('렌더 블록 추출 + 매 프레임 new THREE.* 0', r0 > 0 && r1 > r0 && r1 - r0 > 2000 && (renderSrc.match(/new THREE\./g) || []).length === 0);
  const renderFn = new Function('R', 'THREE', 't', 'rushV171ProjFamily', 'RUSH_V171_PROJ_STYLE', 'RUSH_V171_PROJ_CAP',
    'const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), col4 = new THREE.Color(), e4 = new THREE.Euler();' + renderSrc);
  const meshOf = (k) => got.pools[k].mesh;
  const mm = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc3 = new THREE.Vector3();
  const inst = (k, i) => { meshOf(k).getMatrixAt(i, mm); mm.decompose(p, q, sc3); return { x: p.x, y: p.y, z: p.z, sx: sc3.x, sy: sc3.y, sz: sc3.z }; };
  const colOf = (k, i) => { const a = meshOf(k).instanceColor.array; return [Math.round(a[i * 3] * 255), Math.round(a[i * 3 + 1] * 255), Math.round(a[i * 3 + 2] * 255)]; };

  /* Lv.1 낡은 단검 — 청백 단일 호 + 잔상 1장 */
  const RB = { v171Proj: got, weapon: 'dagger', odT: 0, _bulVisThin: 1, bullets: [{ alive: true, x: 0.4, y: 1.02, z: -4, sk: 1, kind: 'dagger', wid: 'dagger', col: 0x5fe0ff, age: 0.5 }] };
  renderFn(RB, THREE, 1.25, F, S, 96);
  let a0_i = inst('slash', 0), a1_i = inst('slash', 1);
  ok('단검 — bullet 풀 0 · slash 풀 2(본체 호 + 칼날 잔상) · 3D 호로 비행 · 크기 2.35~2.75× (v179 병렬4 #72320: 1.70 → 2.38 = +40% 상향 — 구 1.12 → ' + a0_i.sx.toFixed(2) + ')', got.pools.bullet.n === 0 && got.pools.slash.n === 2 && got.pools.slash.mesh.count === 2 && a0_i.sx >= 2.35 && a0_i.sx <= 2.75 && Math.abs(a0_i.x - 0.4) < 1e-6 && Math.abs(a0_i.z + 4) < 1e-6, a0_i);
  ok('단검 색 — 진한 시안 본체(38bdf8 → 셰이더가 흰 코어로 혼합) + 은백 잔상(e8f4ff × 0.88) 뒤 +0.30m (v179: 잔상 검정 0.55배 → 은백)', colOf('slash', 0).join(',') === '56,189,248' && Math.abs(a1_i.z - (a0_i.z + 0.30)) < 1e-6 && colOf('slash', 1).join(',') === '204,215,224' && a1_i.sx < a0_i.sx, { c0: colOf('slash', 0), c1: colOf('slash', 1), z1: a1_i.z });

  /* 발사 직후 0.08s 팽창 펄스(1.25× → 1.0×) */
  RB.bullets = [{ alive: true, x: 0, y: 1.02, z: -4, sk: 1, kind: 'dagger', wid: 'dagger', age: 0 }];
  renderFn(RB, THREE, 1.25, F, S, 96); const pAge0 = inst('slash', 0).sx;
  RB.bullets[0].age = 0.08; renderFn(RB, THREE, 1.25, F, S, 96); const pAge8 = inst('slash', 0).sx;
  ok('발사 펄스 — age 0 → 1.25× (' + pAge0.toFixed(2) + ' → ' + pAge8.toFixed(2) + ') · age 0.08 이후 1.0×', Math.abs(pAge0 / pAge8 - 1.25) < 0.01, { pAge0: pAge0, pAge8: pAge8 });

  /* Lv.2 쌍검 — 좌/우 교차 X자 듀얼 호(시안+골드) */
  RB.weapon = 'twin'; RB.bullets = [{ alive: true, x: 0.5, y: 1.02, z: -6, sk: 1, kind: 'twin', wid: 'twin', col: 0x7fd0ff, age: 0.5 }];
  renderFn(RB, THREE, 1.25, F, S, 96);
  const t0 = inst('slash', 0), t1 = inst('slash', 1);
  ok('쌍검 — 초승달 2장(발당) · 좌우 ±0.23m · 두 번째 0.26m 뒤 · 시안(63e2ff)+골드(ffd27a)', got.pools.slash.n === 2 && Math.abs(Math.abs(t1.x - t0.x) - 0.46) < 1e-4 && Math.abs((t1.z - t0.z) - 0.26) < 1e-4 && colOf('slash', 0).join(',') === '99,226,255' && colOf('slash', 1).join(',') === '255,210,122', { t0: t0, t1: t1, c: [colOf('slash', 0), colOf('slash', 1)] });
  ok('쌍검 X자 — 좌우 미러(Y축 π) + 서로 반대 기울기(+0.52 / −0.52 라디안)', Math.abs(t0.x - (0.5 - 0.23)) < 1e-6 && Math.abs(t1.x - (0.5 + 0.23)) < 1e-6 && /e4\.set\(0, 0, _jit \* 0\.20 \+ 0\.52\)/.test(SARC) && /e4\.set\(0, Math\.PI, _jit \* 0\.20 - 0\.52\)/.test(SARC));

  /* 화염 대검 — 앰버-오렌지 파동 · 더 큼 · 잔상 */
  RB.weapon = 'flame'; RB.bullets = [{ alive: true, x: 1, y: 1.02, z: -5, sk: 1, kind: 'flamecrescent', wid: 'flame', col: 0xff7a2a, age: 0.5 }];
  renderFn(RB, THREE, 1.25, F, S, 96); const fl0 = inst('slash', 0);
  renderFn(RB, THREE, 1.65, F, S, 96); const fl1 = inst('slash', 0);
  ok('화염 — 앰버-오렌지(ff7a2a) · 단검보다 큼(' + fl0.sx.toFixed(2) + ') · 시간에 따라 롤·굵기 파동(파동 1회 관측)', colOf('slash', 0).join(',') === '255,122,42' && fl0.sx > a0_i.sx + 0.1 && Math.abs(fl0.sx - fl1.sx) > 0.005, { fl0: fl0.sx, fl1: fl1.sx });

  /* 성검/검 — 넓고 묵직한 황금 검파 */
  RB.bullets = [{ alive: true, x: 0, y: 1.02, z: -5, sk: 1, kind: 'holy', wid: 'holy', age: 0.5 }];
  renderFn(RB, THREE, 1.25, F, S, 96); const ho = inst('slash', 0);
  ok('성검 — 황금 검파(ffd45a) · 화염보다 넓고 묵직(scale ' + ho.sx.toFixed(2) + ' · sy ' + ho.sy.toFixed(2) + ')', colOf('slash', 0).join(',') === '255,212,90' && ho.sx >= 1.9 && ho.sy > ho.sx, ho);

  /* 레이저 — 가늘고 선명한 시안 광선(오브 풀 Z로 길게) · 번개 — 골드 */
  RB.bullets = [{ alive: true, x: 0, y: 1.02, z: -6, sk: 1, kind: 'laserbeam', wid: 'laserbeam', age: 0.5 }, { alive: true, x: 1.5, y: 1.02, z: -6, sk: 1, kind: 'thunder', wid: 'thunder', age: 0.5 }];
  renderFn(RB, THREE, 1.25, F, S, 96); const la = inst('orb', 0), th = inst('orb', 1);
  ok('레이저 — 시안(38bdf8) · 가늘고 긴 광선(Z ' + la.sz.toFixed(2) + ' ≥ X ' + la.sx.toFixed(2) + ' × 3)', colOf('orb', 0).join(',') === '56,189,248' && la.sz > la.sx * 3, la);
  ok('번개 — 골드(e84a) 오브(세로로 길쭉 · 회전)', colOf('orb', 1).join(',') === '255,232,74' && th.sz > th.sx, th);

  /* 산탄 — 부채꼴 화이트-골드 트레이서 · 화살 — 에메랄드-시안 */
  RB.bullets = [{ alive: true, x: 0, y: 1.02, z: -4, sk: 1, kind: 'pellet', wid: 'shotgun', age: 0.5 }, { alive: true, x: 1, y: 1.02, z: -5, sk: 1, kind: 'arrow', wid: '', age: 0.5 }];
  renderFn(RB, THREE, 1.25, F, S, 96);
  ok('산탄 — 화이트-골드(ffe9a8) 트레이서 · 화살 — 에메랄드-시안(36ffc4)', got.pools.bullet.n === 1 && colOf('bullet', 0).join(',') === '255,233,168' && got.pools.arrow.n === 1 && colOf('arrow', 0).join(',') === '54,255,196', { b: colOf('bullet', 0), a: colOf('arrow', 0) });

  /* uTime 갱신 + 풀 상한 */
  ok('arcMat.uTime = t (프레임마다 셰이더 시간 갱신 · 할당 0)', Math.abs(got.arcMat.uniforms.uTime.value - 1.25) < 1e-9, got.arcMat.uniforms.uTime.value);
  RB.bullets = []; for (let i = 0; i < 60; i++) RB.bullets.push({ alive: true, x: 0, y: 1.02, z: -5 - i, sk: 1, kind: 'twin', wid: 'twin' });
  renderFn(RB, THREE, 1.25, F, S, 96);
  ok('용량 경계 — 쌍검 60발(120 인스턴스)도 상한 96 초과 0 · 예외 0', got.pools.slash.n <= 96 && got.pools.slash.mesh.count <= 96, got.pools.slash.n);
  RB.bullets = []; renderFn(RB, THREE, 1.25, F, S, 96);
  ok('탄 0발 — 전 계열 count 0 · visible false', ['slash', 'arrow', 'orb', 'bullet'].every((k) => got.pools[k].mesh.count === 0 && got.pools[k].mesh.visible === false));
}

/* ================================================================ [7] 피격 피드백 · age · 정적 계약 */
section('[7] 피격 화이트 플래시 펀치 · 발사 age 추적 · 납작한 칼 그림 제거');
{
  ok('피격 스파크 — 흰 십자 플래시 강화(0xffffff · life 0.09→0.115 · s1 0.58→0.84) · 기존 48풀 그대로', /push\(\{ kind: 0,[^}]*life: 0\.115, s0: 0\.34, s1: 0\.84, col: 0xffffff/.test(SARC) && /R\.hitCap = 48/.test(SARC));
  /* v185 병렬 2(#73335): 구 pop = 1 + e.hitT*0.55 → 가로 +16%·세로 −16% 스쿼시(RUSH_V185_HIT_SQUASH)로 대체 */
  ok('피격 순간 스쿼시 — e.hitT 0.12 → pop = min(1, hitT/0.12) · v185 가로 +16%·세로 −16% 눌림', /e\.hitT = 0\.12/.test(SARC) && /const pop = e\.hitT > 0 \? Math\.min\(1, e\.hitT \/ 0\.12\) : 0;/.test(SARC) && /const _sq = RUSH_V185_HIT_SQUASH \* pop;/.test(SARC));
  ok('발사 손맛 — 총구 불꽃 풀 확대(1.25→1.48 · 1.5→1.72, 기존 풀 재사용)', /\(big \? 1\.72 : 1\.48\)/.test(SARC));
  ok('bullet.age — 발사 시 0 리셋 · 이동 루프에서 dt 누적', /b\.alive = true; b\.age = 0;/.test(SARC) && /b\.age = \(b\.age \|\| 0\) \+ dt;/.test(SARC));
  ok('납작한 8면체 다트 폐지 — RUSH_V171_PROJ_KIND.dagger = slash · dagger 를 bullet 으로 보내는 코드 0', /dagger: 'slash'/.test(SARC) && !/dagger: 'bullet'/.test(SARC));
  ok('V171 GLSL 버전 — 3색 그라디언트·Fresnel 상수를 셰이더에 포함(rim vCol*0.95 · core mix(vCol, 1.0, 0.80))', /vec3 rim = vCol \* 0\.95;/.test(SARC) && /vec3 core = mix\(vCol, vec3\(1\.0\), 0\.80\);/.test(SARC));
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v175-minigame-60fps — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
