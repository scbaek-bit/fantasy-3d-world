/* v185 병렬 1 — 60fps(:has 0) 유지 + 미니게임·본게임 그래픽 선명도/조명/질감 복원 + '높음' 설정 존중 (#73365)
   실행: node tests/v185-gfx-restore.test.js  (순수 Node · 실제 THREE r149 · VM 하네스 · Playwright/스크린샷 0)
   [0] 문법 · 금기(:has( 0 · blur 0 · text-stroke 0) · 산출물
   [1] petland-arcade.js — 등급별 DPR(절약 1.0 · 자동 1.5→1.25 · 높음 2.0→1.5) · 스쿼드/적 캡 상향 · 접지 그림자 1콜 · 조명 복원
   [2] petland-v182-fps-hud.js — 모바일 DPR 캡이 화질 등급을 존중(자동 1.5/1.25 · 높음 2.0/1.5 · 절약 1.0) · 2D ctxOf DPR 복원
   [3] petland-v108-aqua3d.js — 등급별 상한(절약 17 · 자동 30 · 높음 70) · 섬 지오 · DPR · 2D 오버레이 1:1
   [4] petland-v183-root-fps.js · petland-world.js — 높음 강제 하향 우회 · 모바일 아케이드 DPR 상한 래퍼
   [5] CSS — 스위트 팡팡! 보석 box-shadow/광택 그라데이션 복원(drop-shadow 필터 0) · 타일 트리오 1회 베이크 광택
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
const AQUA = read('js/petland-v108-aqua3d.js');
const GAMES = read('js/petland-v106-games.js');
const ROOTFPS = read('js/petland-v183-root-fps.js');
const WORLD = read('js/petland-world.js');
const CSS = read('arcade-play.css');
const THREE = require(P('lib/three.min.js'));

/* ================================================================ [0] 문법 · 금기 */
section('[0] 문법 · 금기 — :has( 0 · blur 0 · text-stroke 0 · 새 파일만');
{
  let syn = true; const errs = [];
  ['js/petland-arcade.js', 'js/petland-v182-fps-hud.js', 'js/petland-v108-aqua3d.js', 'js/petland-v106-games.js', 'js/petland-v183-root-fps.js', 'js/petland-world.js', 'js/bundle-v121-perf.js', 'js/bundle-v96-mega.js'].forEach((f) => {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; errs.push(f); }
  });
  ok('문법 — 수정 8파일 node --check 통과', syn, errs);
  const cssFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css'));
  const CSS_ALL = cssFiles.map((f) => read(f)).join('\n');
  ok('전 CSS :has( 0건 유지 (v184 계약)', (CSS_ALL.match(/:has\(/g) || []).length === 0, (CSS_ALL.match(/:has\(/g) || []).length);
  ok('전 CSS backdrop-filter blur 차단 유지 — blur( 는 blur(0) 만', !/blur\((?!0\))/.test(CSS_ALL) && (CSS_ALL.match(/\bblur\(/g) || []).length === 11, (CSS_ALL.match(/\bblur\(/g) || []).length);
  const v185Css = CSS.slice(CSS.indexOf('/* ================================================================ v185 병렬 1'));
  ok('v185 CSS 블록 — :has( · blur( · text-stroke 0 · drop-shadow 필터 0', v185Css.length > 0 && !/:has\(/.test(v185Css) && !/\bblur\(/.test(v185Css) && !/text-stroke/.test(v185Css) && !/drop-shadow/.test(v185Css));
  const bundles = fs.readdirSync(P('js')).filter((f) => /^bundle-.*\.js$/.test(f));
  /* v185 통합 가드: 병렬 2(팡팡 러시! TTK·타격감, 5d8a05f)의 field 번들 v185 주석·상수(BARRIER_DMG_K·_bossFlashOn) 허용 — 병렬 1 소유는 v96-mega·v121-perf 2곳뿐 */
  ok('번들 11개 — v185 병렬 1 수정은 tileking 베이크(v96-mega)·anisotropy 4(v121-perf) 2곳 + 병렬 2 field(v152-163) 허용 · 나머지 8개 번들 무접촉', bundles.length === 11 && bundles.filter((f) => /v185|rush185|V185_/.test(read('js/' + f))).sort().join(',') === 'bundle-v121-perf.js,bundle-v152-163-field.js,bundle-v96-mega.js');
  ok('신규 모듈 파일 0 — 기존 파일만 수정(v185 병렬 1)', !fs.readdirSync(P('js')).some((f) => /v185/.test(f)));
  ok('index.html 캐시버스터 ?v=185 승격(배포) · 구버전 ?v=184 잔존 0', /petland-arcade\.js\?v=185/.test(read('index.html')) && !/\?v=184/.test(read('index.html')));
}

/* ================================================================ [1] petland-arcade.js */
section('[1] petland-arcade.js — 등급별 DPR · 캡 · 접지 그림자 · 조명 복원(비용 0)');
{
  const a0 = SARC.indexOf('const RUSH_V185_DPR_STD_CAP');
  const a1 = SARC.indexOf('/* v185: 접지 그림자');
  ok('v185 상수·헬퍼 블록 추출', a0 > 0 && a1 > a0);
  const code = SARC.slice(a0, a1) + '\nreturn { rush185GfxProfile, rush185RawDpr, rush185DprCap, rush185DprFloor, rush185DprObserve, rush185DprTick, rush185StartDpr, rush185EnemyCap, rush185EscortCap, DPR: _RUSH185_DPR };';
  const mk = (w) => new Function('W', 'window', '_RUSH182_PERF', 'rush182Mobile', 'RUSH_V182_MOBILE_DPR', 'RUSH_V182_MOBILE_SQUAD_VIS_CAP', 'RUSH_V182_MOBILE_ENEMY_CAP', 'RUSH_V182_MOBILE_ESCORT_CAP', 'RUSH_V173_ENEMY_CAP', 'RUSH_V173_ESCORT_CAP', 'RUSH_SQUAD_VIS_CAP', code)(
    w, { devicePixelRatio: w.__dpr }, { ms: 16.7, fps: 60, frames: 60 }, () => w.isMobile, 1.0, 12, 36, 30, 56, 48, 28);
  const mkR = (dpr) => ({ isMobile: true, quality: 'mid', qualityMode: 'auto', __dpr: dpr, arcadeMinDpr: 0, arcadeMaxDpr: 0, renderer: { _pr: 1, setPixelRatio(v) { this._pr = v; }, getPixelRatio() { return this._pr; } } });
  {
    const w = mkR(2.625); const F = mk(w); F.rush185StartDpr({});
    ok('자동(auto) DPR 2.625 → 1.5 (1.0 고정 폐지) · min 1.25 · max 1.5', F.rush185DprCap() === 1.5 && w.renderer._pr === 1.5 && w.arcadeMinDpr === 1.25 && w.arcadeMaxDpr === 1.5, { cap: F.rush185DprCap(), pr: w.renderer._pr, min: w.arcadeMinDpr, max: w.arcadeMaxDpr });
    ok('자동 프로필 · 캡 12/36/30 유지(60fps 안전선)', F.rush185GfxProfile() === 'std' && F.rush185EnemyCap() === 36 && F.rush185EscortCap() === 30);
    ok('35fps 미만(40ms) 지속 → 1.25 한 단계 강등(바닥 1.0 추락 0)', (() => { F.setSlow ? F.setSlow(true) : (F.DPR.slow = true); return F.rush185DprCap() === 1.25 && F.rush185DprFloor(1.25) === 1.25; })());
    ok('저프레임 해제 → 상한 1.5 복귀', (() => { F.DPR.slow = false; return F.rush185DprCap() === 1.5; })());
    ok('기기 DPR 1.0(저해상도) → 1.0 (강제 업스케일 0)', (() => { const w2 = mkR(1.0); const F2 = mk(w2); F2.rush185StartDpr({}); return F2.rush185DprCap() === 1.0 && w2.renderer._pr === 1.0; })());
  }
  {
    const w = mkR(2.625); w.qualityMode = 'high'; w.quality = 'high'; const F = mk(w); F.rush185StartDpr({});
    ok('#73365 높음(high) — DPR 2.625 → 2.0 (min(dpr,2.0)) · min 1.75 · max 2.0', F.rush185GfxProfile() === 'high' && F.rush185DprCap() === 2.0 && w.renderer._pr === 2.0 && w.arcadeMinDpr === 1.75 && w.arcadeMaxDpr === 2.0, { cap: F.rush185DprCap(), pr: w.renderer._pr, min: w.arcadeMinDpr, max: w.arcadeMaxDpr });
    ok('높음 캡 상향 — 분대 24(12→24) · 적 44(36→44) · 호위 36(30→36)', F.rush185EnemyCap() === 44 && F.rush185EscortCap() === 36);
    ok('높음 저프레임(40ms) → 1.5 (1.0 바닥 추락 0)', (() => { F.DPR.slow = true; return F.rush185DprCap() === 1.5; })());
    const w3 = mkR(1.5); w3.qualityMode = 'high'; const F3 = mk(w3);
    ok('높음 · 기기 DPR 1.5 → 1.5 (기기값 초과 업스케일 0)', F3.rush185DprCap() === 1.5);
  }
  {
    const w = mkR(2.625); w.qualityMode = 'low'; w.quality = 'low'; const F = mk(w); F.rush185StartDpr({});
    ok('절약(low) — DPR 1.0 고정 · min/max 1.0 · 캡 12/36/30 유지', F.rush185GfxProfile() === 'low' && F.rush185DprCap() === 1.0 && w.renderer._pr === 1.0 && w.arcadeMinDpr === 1.0 && w.arcadeMaxDpr === 1.0 && F.rush185EnemyCap() === 36);
  }
  {
    const w = mkR(2.625); const F = mk(w); w.renderer._pr = 1.0; F.rush185StartDpr({});
    ok('rush185DprTick — 자동에서 renderer 1.0 → 1.5 복원 호출 1회 · 같은 값 재호출 0(버퍼 재할당 0)', (() => { let sets = 0; const orig = w.renderer.setPixelRatio; w.renderer.setPixelRatio = function (v) { sets++; return orig.call(this, v); }; w.renderer._pr = 1.0; F.rush185DprTick(); const a = sets; F.rush185DprTick(); return a === 1 && sets === 1 && w.renderer._pr === 1.5; })());
  }
  /* rush182SquadVisCap 등급 분기 */
  const sq = SARC.slice(SARC.indexOf('function rush182SquadVisCap(){'), SARC.indexOf('function rush182Tier(){'));
  ok('rush182SquadVisCap v185 — 높음 24 · 자동/절약 12 · 비모바일 28', /rush185GfxProfile\(\) === 'high' \? RUSH_V185_HIGH_SQUAD_VIS_CAP : RUSH_V182_MOBILE_SQUAD_VIS_CAP/.test(sq));
  /* 원시 1.0 강제 제거 */
  ok('v182 모바일 DPR 1.0 강제 코드 제거 — updateArcade/startRush/startSurvival 에 RUSH_V182_MOBILE_DPR 대입 0', !/W\.arcadeMaxDpr = RUSH_V182_MOBILE_DPR/.test(SARC) && !/W\.arcadeMinDpr = RUSH_V182_MOBILE_DPR/.test(SARC) && /rush185DprTick\(\);\n  if \(AR\.active === 'rush'\)/.test(SARC));
  /* 접지 그림자 — 실제 THREE r149 InstancedMesh 1콜 */
  const c0 = SARC.indexOf('function v185ContactTex(){');
  const c1 = SARC.indexOf('/* ================================================================ v182');
  /* contact helpers sit inside v185 block before v182? locate end by v185Scr/v185ContactAdd end */
  const ce = SARC.indexOf('function v185ContactAdd', c0) + SARC.slice(SARC.indexOf('function v185ContactAdd', c0)).indexOf('\n}\n') + 3;
  ok('접지 그림자 헬퍼 추출 (v185ContactTex/Build/Scr/Add)', c0 > 0 && ce > c0 + 100);
  const ccode = SARC.slice(c0, ce) + '\nreturn { v185ContactBuild, v185Scr, v185ContactAdd, v185ContactTex, _V185_SCR: typeof _V185_SCR !== "undefined" ? _V185_SCR : null };';
  {
    const grad = { addColorStop() {} };
    const doc = { createElement() { return { width: 0, height: 0, getContext() { return { fillStyle: '', fillRect() {}, createRadialGradient() { return grad; } }; } }; } };
    const W = { tex: {} };
    const CF = new Function('THREE', 'W', 'document', ccode)(THREE, W, doc);
    const scene = { kids: [], add(o) { this.kids.push(o); } };
    const im = CF.v185ContactBuild(scene, 'testContact', 96);
    ok('접지 그림자 — InstancedMesh 1개(1 드로우콜) · 상한 96 · 장면 add 1회 · 초기 count 0', !!im && im.isInstancedMesh === true && scene.kids.length === 1 && im.instanceMatrix.count === 96 && im.count === 0 && im.material.transparent === true && im.material.depthWrite === false && im.frustumCulled === false);
    const s1 = CF.v185Scr(); CF.v185ContactAdd(s1, im, 0, 1.5, -2, 0.8, 0.03); CF.v185ContactAdd(s1, im, 1, -3, 4, 2.6, 0.026);
    const s2 = CF.v185Scr();
    ok('접지 그림자 갱신 — 스크래치 재사용(프레임당 new THREE 0) · 2인스턴스 행렬 기록', s1 === s2 && (() => { im.count = 2; const a = new THREE.Matrix4(); im.getMatrixAt(0, a); return Math.abs(a.elements[12] - 1.5) < 1e-6 && Math.abs(a.elements[14] - (-2)) < 1e-6; })());
    ok('접지 그림자 — v185ContactTex 캔버스 텍스처 1회 캐시(W.tex.v185Contact)', CF.v185ContactTex() === CF.v185ContactTex() && !!(W.tex && W.tex.v185Contact));
  }
  ok('러시·웨이브 — R.contactSh/S.contactSh 각 1개 만들고 매 프레임 1콜로 갱신(개별 Mesh 0)', /R\.contactSh = v185ContactBuild\(sc, 'rushContactSh', RUSH_V185_CONTACT_MAX\)/.test(SARC) && /S\.contactSh = v185ContactBuild\(sc, 'svContactSh', RUSH_V185_CONTACT_MAX\)/.test(SARC) && /if \(R\.contactSh\) \{/.test(SARC) && /if \(S\.contactSh\) \{/.test(SARC) && !/\.contactSh = new THREE\.Mesh/.test(SARC));
  ok('조명 복원 — 저비용 HemisphereLight+DirectionalLight 림/키(점광원 추가 0) · 하늘광 ×1.35 · 주광 ×1.08 · 림 0.24/0.34', /const rrim = new THREE\.DirectionalLight\(0xbfe0ff, rush185GfxProfile\(\) === 'high' \? 0\.34 : 0\.24\)/.test(SARC) && /\(bm\.hemi != null \? bm\.hemi : 0\.22\) \* 1\.35/.test(SARC) && /\(bm\.dirI != null \? bm\.dirI : 1\.38\) \* 1\.08/.test(SARC) && /R\.fillLight\.intensity = \(rush185GfxProfile\(\) === 'low'\) \? 0\.10 : 0\.18/.test(SARC));
  ok('몬스터 웨이브 조명 — 하늘광 0.80→0.95 · 주광 1.45→1.58 · 보조 1.05→1.15 · 쿨림 0.22 추가 · 모바일 PointLight 높음만', /th\.hemi\[2\] \* 0\.95 \* _lm/.test(SARC) && /th\.dirI \* 1\.58 \* _lm/.test(SARC) && /th\.fillI \* 1\.15 \* _lm/.test(SARC) && /const svRim = new THREE\.DirectionalLight\(0x9fd2ff, 0\.22\)/.test(SARC) && /if \(i % 8 === 0 && \(!W\.isMobile \|\| rush185GfxProfile\(\) === 'high'\)\)/.test(SARC));
  ok('그림자 게이트 — _v185ShOn: low/ultra OFF · 모바일은 높음만 4Hz 경량 실시간 그림자 · 자동/절약은 접지 그림자', /const _v185ShOn = \(W\.quality !== 'low' && W\.quality !== 'ultra'\) && \(!W\.isMobile \|\| rush185GfxProfile\(\) === 'high'\);/.test(SARC));
  ok('svAdaptQuality — 모바일 등급별 하한(절약 1.0 · 자동 1.25 · 높음 1.5)', /_p185 === 'high' \? 1\.5 : \(_p185 === 'low' \? 1\.0 : 1\.25\)/.test(SARC));
  /* v185 통합 가드: 병렬 2(팡팡 러시! TTK)와 같은 arcadeDebug.v185 키 하나로 통합 — gfx 항목은 hit: 다음 별도 표식 아래에 그대로 존재 */
  ok('v185 검증 훅 — arcadeDebug.v185 (DPR·캡·접지 그림자 상태 · 병렬 2와 단일 키 통합)', /v185: \{\n    hit: RUSH_V185_HIT,[\s\S]{0,2500}stdCap: RUSH_V185_DPR_STD_CAP/.test(SARC) && /contactBuild: v185ContactBuild, contactTex: v185ContactTex/.test(SARC));
}

/* ================================================================ [2] FpsHud */
section('[2] petland-v182-fps-hud.js — 모바일 DPR 캡이 화질 등급을 존중 · 2D ctxOf 복원');
{
  function loadHud(mode, dpr) {
    const calls = [];
    const doc = { readyState: 'complete', body: { appendChild() {} }, documentElement: { setAttribute() {} }, createElement() { return { id: '', style: {}, setAttribute() {}, getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; } }; }, getElementById() { return null; }, addEventListener() {} };
    const win = { document: doc, navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile' }, matchMedia: () => ({ matches: true }), performance: { now: () => 1000 }, addEventListener() {}, removeEventListener() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {}, devicePixelRatio: dpr || 2.625,
      CPL: { W: { isMobile: true, qualityMode: mode, quality: mode === 'auto' ? 'mid' : mode, renderer: { info: { render: { calls: 0, triangles: 0 } }, _pr: 2.25, getPixelRatio() { return this._pr; }, setPixelRatio(v) { this._pr = v; } }, arcade: { active: null }, arcadeDebug: { v182: { tier() { return 0; } } } },
        V96: { ctxOf(cv, w, h, cap) { calls.push(cap); return {}; } } } };
    win.window = win; win.self = win;
    const ctx = vm.createContext(win);
    vm.runInContext(HUD, ctx, { filename: 'petland-v182-fps-hud.js' });
    return { H: win.CPL.FpsHud, W: win.CPL.W, calls, V96: win.CPL.V96 };
  }
  {
    const A = loadHud('auto'); const g = A.H.installMobilePerfGuards();
    ok('자동(auto) — mobileDprCap 1.5 (기본 60fps) · 가드 플래그 __v182AquaDpr=false · __v183AquaShadowOff=false', A.H.mobileDprCap() === 1.5 && g.aquaFlag === true && A.W.__v182AquaDpr === false && A.W.__v183AquaShadowOff === false && A.W.__v183AquaMobile === true, A.H.guards());
    A.V96.ctxOf({}, 412, 915, 2);
    ok('자동 2D ctxOf capDpr 2 → 1.5 (v183 1.0 고정 폐지 · 픽셀 2.25배 복원)', A.calls.length === 1 && A.calls[0] === 1.5, A.calls);
    A.W.renderer._pr = 2.25; const c0 = A.H.enforceMobileDprCap();
    ok('자동 들판 DPR 캡 — 2.25 → 1.5', c0 === 1.5 && A.W.renderer._pr === 1.5);
    /* 저프레임 강등 */
    const s = A.H._internals.sample; let ts = 10000; s(ts); for (let i = 0; i < 16; i++) { ts += 83; s(ts); }
    ok('자동 저프레임(12fps·35fps 미만) → 캡 1.25 (한 단계 강등) · ctxOf 1.25', A.H.mobileDprCap() === 1.25 && (A.V96.ctxOf({}, 412, 915, 2), A.calls[A.calls.length - 1] === 1.25), { cap: A.H.mobileDprCap(), last: A.calls[A.calls.length - 1] });
    A.W.renderer._pr = 2.25; const cSlow = A.H.enforceMobileDprCap();
    ok('자동 저프레임 들판 — 2.25 → 1.25 (1.0 바닥 추락 0)', cSlow === 1.25 && A.W.renderer._pr === 1.25);
  }
  {
    const B = loadHud('high'); B.H.installMobilePerfGuards();
    B.V96.ctxOf({}, 412, 915, 2);
    ok('#73365 높음(high) — mobileDprCap 2.0 · 2D ctxOf 2.0 (min(dpr,2.0) 선명)', B.H.mobileDprCap() === 2.0 && B.calls[0] === 2.0, { cap: B.H.mobileDprCap(), calls: B.calls });
    B.W.renderer._pr = 2.25; const ch = B.H.enforceMobileDprCap();
    ok('높음 들판 DPR 캡 — 2.25 그대로 두지 않고 2.0 상한(기기 2.625 대비 선명) · __v183AquaShadowOff=false', ch === 2.0 && B.W.renderer._pr === 2.0 && B.W.__v183AquaShadowOff === false);
    const s = B.H._internals.sample; let ts = 10000; s(ts); for (let i = 0; i < 16; i++) { ts += 83; s(ts); }
    ok('높음 저프레임 → 1.5 강등(자동 1.25보다 선명)', B.H.mobileDprCap() === 1.5, B.H.mobileDprCap());
  }
  {
    const L = loadHud('low'); L.H.installMobilePerfGuards();
    L.V96.ctxOf({}, 412, 915, 2);
    ok('절약(low) — mobileDprCap 1.0 · 2D ctxOf 1.0(초경량 그대로) · __v183AquaShadowOff=true', L.H.mobileDprCap() === 1.0 && L.calls[0] === 1.0 && L.W.__v183AquaShadowOff === true, { cap: L.H.mobileDprCap(), calls: L.calls });
  }
  ok('소스 — V183_DPR_CAP 고정 표 제거 · gfxProfile/isSlowFps 로 등급·저프레임 판정', !/V183_DPR_CAP/.test(HUD) && /function gfxProfile\(\)/.test(HUD) && /function isSlowFps\(\)\{ return fpsAvg > 0 && fpsAvg < V185_SLOW_FPS; \}/.test(HUD) && /V185_DPR_HIGH = \[2\.0, 1\.5\]/.test(HUD));
}

/* ================================================================ [3] aqua */
section('[3] petland-v108-aqua3d.js — 등급별 밀도 복원 · 섬 지오 · DPR · 2D 오버레이 1:1');
{
  const q0 = AQUA.indexOf('function _aqGfxProfile(){');
  const q1 = AQUA.indexOf('/* v170(#44553·#44555): 사용자 화질 설정', q0);
  ok('v185 등급 헬퍼 블록 추출', q0 > 0 && q1 > q0);
  const TABLE = { reef_arch: 1, reef_rock: 1, wreck_chest: 1, column_sunken: 1, column_fallen: 1, giant_clam: 1, anemone: 1, coral_brain: 1, coral_fan: 1, coral_branch: 1, coral_tube: 1, coral_soft: 1, coral_table: 1, urchins: 1, sponge_barrel: 1, amphora: 1, seagrass: 2, kelp: 2, light_rays: 2, bubble_stream: 1 };
  const mkA = (mode, dpr) => new Function('W', '_aquaIsMobile', 'AQ183_MOBILE_REEF_CAP', 'AQ183_MOBILE_FOOD_MAX', 'AQ183_MOBILE_SCHOOL_MAX', 'AQ183_MOBILE_CRIT_CAP', AQUA.slice(q0, q1) + '\nreturn { _aqGfxProfile, _aqMobLevel, _aqMob183, _aqLow183, _aqReefCap183, _aqCritCap183, _aqSchoolCap183, _aqFoodPer183, _aqFoodMax183 };')({ qualityMode: mode, quality: mode === 'auto' ? 'mid' : mode }, () => true, TABLE, 12, 4, 2);
  const low = mkA('low'), std = mkA('auto'), high = mkA('high');
  ok('절약(low) — 등급 레벨 1 · reef_arch 1 · seagrass 2 · crit 2 · school 4 · food 1/12', low._aqMobLevel() === 1 && low._aqLow183() === true && low._aqReefCap183('reef_arch') === 1 && low._aqReefCap183('seagrass') === 2 && low._aqCritCap183() === 2 && low._aqSchoolCap183() === 4 && low._aqFoodPer183() === 1 && low._aqFoodMax183() === 12);
  ok('자동(auto) v185 — 레벨 2 · reef_arch 2 · seagrass 4 · kelp 4 · crit 3 · school 8 · food 2/24 (v183 17 → 30 인스턴스)', std._aqMobLevel() === 2 && std._aqMob183() === true && std._aqReefCap183('reef_arch') === 2 && std._aqReefCap183('seagrass') === 4 && std._aqReefCap183('kelp') === 4 && std._aqCritCap183() === 3 && std._aqSchoolCap183() === 8 && std._aqFoodPer183() === 2 && std._aqFoodMax183() === 24);
  ok('#73365 높음(high) — 레벨 0(상한 없음) · reefCap 0 · crit/school/food 0 · _aqMob183 false (전체 밀도 70)', high._aqMobLevel() === 0 && high._aqMob183() === false && high._aqReefCap183('reef_arch') === 0 && high._aqCritCap183() === 0 && high._aqSchoolCap183() === 0 && high._aqFoodPer183() === 0);
  ok('섬 지오 단순화는 절약 전용(_aqLow183) — 자동/높음은 산호 가득한 313tri 원본', /if \(_aqLow183\(\)\) \{ cCyl\(acc, 0\.1, 0\.15, 0\.46, 6/.test(AQUA) && /if \(_aqMob183\(\)\) \{ cCyl/.test(AQUA) === false);
  /* DPR 함수 추출 */
  const d0 = AQUA.indexOf('function _aquaDprQualityCap(baseDpr){');
  const d1 = AQUA.indexOf('/* v175 병렬5: 아쿠아 3D 저사양 판정', d0);
  const e0 = AQUA.indexOf('function _aquaDprV179(mob, baseDpr, dprMul){');
  const e1 = AQUA.indexOf('/* ================================================================ v168(44391)', e0);
  ok('DPR 함수 추출', d0 > 0 && d1 > d0 && e0 > 0 && e1 > e0);
  const mkD = (mode, dev) => new Function('W', 'window', '_aqGfxProfile', '_aquaHighQuality', AQUA.slice(d0, d1) + AQUA.slice(e0, e1) + '\nreturn { _aquaDprQualityCap, _aquaDprV179 };')(
    { qualityMode: mode, quality: mode === 'auto' ? 'mid' : mode }, { devicePixelRatio: dev, CPL_LOWSPEC: null }, mkA(mode, dev)._aqGfxProfile, () => false);
  ok('아쿠아 DPR 자동 — 3.5 → 1.5 · dprMul 0.5 → 1.25 하한 · 점질 cap 1.5', mkD('auto', 3.5)._aquaDprV179(true, 1.5, 1) === 1.5 && mkD('auto', 3.5)._aquaDprV179(true, 1.5, 0.5) === 1.25 && mkD('auto', 2.625)._aquaDprQualityCap(2.25) === 1.5);
  ok('아쿠아 DPR 높음 — 3.5 → 2.0 · dprMul 0.5 → 1.5 하한 · cap 2.0', mkD('high', 3.5)._aquaDprV179(true, 1.5, 1) === 2.0 && mkD('high', 3.5)._aquaDprV179(true, 1.5, 0.5) === 1.5 && mkD('high', 2.625)._aquaDprQualityCap(2.25) === 2.0);
  ok('아쿠아 DPR 절약 — 1.0 고정 · cap 1.0', mkD('low', 3.5)._aquaDprV179(true, 1.5, 1) === 1.0 && mkD('low', 3.5)._aquaDprQualityCap(2.25) === 1.0);
  ok('아쿠아 그림자 — 높음만 모바일 허용(자동/절약 OFF) · tier183≥1 적응 OFF 유지', /if \(_aquaIsMobile\(\) && _aqGfxProfile\(\) !== 'high'\) return true;/.test(AQUA) && /const _shT183 = \(A3\.tier183 \| 0\) >= 1;/.test(AQUA));
  ok('아쿠아 1.0 고정 플래그 제거 — __v182AquaDpr return 1 0건', !/__v182AquaDpr\) return 1/.test(AQUA) && !/W\.__v182AquaDpr\) return 1/.test(GAMES));
  ok('오션 2D 오버레이 DPR — 절약 1.0 · 자동 min(dpr,1.5) · 높음 min(dpr,2.0) (3D 와 1:1)', /if \(_p === 'low'\) return 1\.0;/.test(GAMES) && /if \(_p === 'high'\) return Math\.max\(1\.5, Math\.min\(2\.0, dv\)\);/.test(GAMES) && /return Math\.max\(1\.25, Math\.min\(1\.5, dv\)\);/.test(GAMES));
}

/* ================================================================ [4] root fps · world */
section('[4] petland-v183-root-fps.js · petland-world.js — 높음 강제 하향 우회');
{
  const r0 = ROOTFPS.indexOf('function arcadeDprCap()');
  const r1 = ROOTFPS.indexOf('  /* ── ②', r0);
  const r2 = ROOTFPS.indexOf('/* ── ③', r0);
  ok('root-fps DPR 래퍼 — arcadeDprRange 등급별 cap/floor(절약 1.0/1.0 · 자동 1.5/1.25 · 높음 2.0/1.5)', /function arcadeDprRange\(\)/.test(ROOTFPS) && /var cap = prof === 'high' \? Math\.min\(raw, 2\.0\) : \(prof === 'low' \? 1\.0 : Math\.min\(raw, 1\.5\)\);/.test(ROOTFPS) && /var floor = prof === 'high' \? 1\.5 : \(prof === 'low' \? 1\.0 : 1\.25\);/.test(ROOTFPS) && !/want = FIXED_DPR;/.test(ROOTFPS));
  const mkR = (mode, dpr) => new Function('cplW', 'root', ROOTFPS.slice(r0, r2) + '\nreturn { arcadeDprRange, arcadeDprCap };')(
    () => ({ isMobile: true, qualityMode: mode, quality: mode === 'auto' ? 'mid' : mode }), { devicePixelRatio: dpr });
  ok('root-fps 실동작 — 자동 2.625: 1.5/1.25 · 높음 2.0/1.5 · 절약 1.0/1.0', (() => { const a = mkR('auto', 2.625).arcadeDprRange(), h = mkR('high', 2.625).arcadeDprRange(), l = mkR('low', 2.625).arcadeDprRange(); return a.cap === 1.5 && a.floor === 1.25 && h.cap === 2.0 && h.floor === 1.5 && l.cap === 1.0 && l.floor === 1.0; })());
  ok('petland-world.js — 야생 펫 26m 컷은 높음(high)에서 해제(자동/절약만 컷)', /const _wHigh185 = _qm185 === 'high'/.test(WORLD) && /const _mw183 = \(W\.isMobile && W\.__v183AquaMobile === true && !_wHigh185\) \? 676 : 0;/.test(WORLD));
  ok('bundle-v121-perf.js — 고화질 anisotropy 최대 4(아케이드 arAnisoCap 과 동일)', /var target = Math\.min\(4, maxA\);/.test(read('js/bundle-v121-perf.js')));
}

/* ================================================================ [5] CSS · 타일 */
section('[5] CSS · 타일 트리오 — box-shadow/광택/베벨 질감 복원(drop-shadow 필터 0)');
{
  const v185Css = CSS.slice(CSS.indexOf('/* ================================================================ v185 병렬 1'));
  ok('스위트 팡팡! .m3-tile — box-shadow 하이라이트·베벨 + radial/linear 광택 그라데이션', /#m3Board \.m3-cell \.m3-tile \{[\s\S]{0,600}radial-gradient\(circle at 32% 24%/.test(v185Css) && /box-shadow: inset 0 2px 0 rgba\(255,255,255,\.88\)/.test(v185Css) && /linear-gradient\(180deg/.test(v185Css));
  ok('스위트 팡팡! 특수 타일 — 줄/열 시안 글로우 · 폭탄 오렌지 · 무지개 화이트 box-shadow', /\.m3-tile\.sp-row,[\s\S]{0,300}0 0 10px 2px rgba\(64,180,255,\.78\)/.test(v185Css) && /\.m3-tile\.sp-bomb \{[\s\S]{0,300}0 0 10px 2px rgba\(255,150,40,\.82\)/.test(v185Css) && /\.m3-tile\.sp-rainbow \{[\s\S]{0,300}0 0 11px 3px rgba\(255,255,255,\.86\)/.test(v185Css));
  ok('v185 CSS — filter 속성 0(무거운 drop-shadow 되살림 금지) · box-shadow 만 사용', !/filter\s*:/.test(v185Css));
  const MEGA = read('js/bundle-v96-mega.js');
  ok('타일 트리오 tkBakeTileCv — 1회 베이크 대각선 광택·하단 베벨·클립 글로우 추가(런타임 비용 0)', /v185: 탱글한 타일 질감/.test(MEGA) && /createLinearGradient\(ox \+ 2, oy \+ 2, ox \+ 44, oy \+ 44\)/.test(MEGA) && /rgba\(40,60,72,\.16\)/.test(MEGA) && /const _gg2 = x\.createLinearGradient/.test(MEGA));
  ok('타일 트리오 42장 drawImage 루프 유지 — 매 프레임 그라데이션 생성 0(베이크 1회)', (() => { const ti = MEGA.indexOf('function tileDraw(){'); const td = MEGA.slice(ti, ti + 9000); return /drawImage\(img, r\.x - TK_BAKE_PAD/.test(td) && !/createLinearGradient\(ox \+ 2/.test(td) && !/_gg2/.test(td); })());
}

console.log('\n============================================================');
console.log('  v185-gfx-restore — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
