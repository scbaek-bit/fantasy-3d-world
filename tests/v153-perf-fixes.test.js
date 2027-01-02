/* v153 병렬 6 — 모바일 GPU 병목 Top 5 실전 패치 Node 전용 검증 (Chromium 0 · 결정적 · vm + repo lib/three.min.js r149)
   실행: node tests/v153-perf-fixes.test.js
   검증:
     [1] 구문(node --check 3파일) · index.html 로드 순서(mobile-perf → perf-fixes → arcade · ?v=151) · SAVE_KEY/SAVE_VERSION 불변 · 무접촉 파일 해시
     [2] 모듈 API 표면(window.CPL.PERF_FIXES · window.CPLPerfFixes · TUNE) · 이중 로드 가드 · 예외 0
     [3] 병목① 아쿠아3D — preserveDrawingBuffer:false · 모바일 antialias off · PCFShadowMap/PCFSoft · 512/1024 · DPR 1.75/2
         + 실제 패치 소스 식(_aqOpts · dpr · shadowMap.type · _sms)을 그대로 추출해 mobile/desktop·모듈 유/무 실행 · WebGL readback 0
     [4] 병목② anisotropy 8 하드코딩 0 → arAnisoCap() = Math.min(4, maxAniso) (16→4 · 2→2 · 없음→4) · 실제 소스 식 실행
     [5] 병목③ 아케이드 그림자 — 매 프레임 shadowMap.autoUpdate=true 0 · 모바일/low·ultra autoUpdate=false + 250ms(4Hz) 1회성 needsUpdate · 데스크톱 mid/high 유지 · 타입 원복
     [6] 병목⑤ 기존 petland-v153-mobile-perf.js(9352133 · 동일 블롭) 연동 — applyShadowPolicy 정책 1회만 · requestShadowUpdate 4Hz 위임 · 데스크톱 복귀
     [7] 회귀 0 — 기존 테스트 11종 실행 PASS · docs/V153-PERF-FIXES.md 전/후 표 존재
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const MOD = read('js/petland-v153-perf-fixes.js');
const MP_SRC = read('js/petland-v153-mobile-perf.js');
const AQ = read('js/petland-v108-aqua3d.js');
const ARC = read('js/petland-arcade.js');
const HTML = read('index.html');
const MOB_PERF_SHA = '93e0fdbae3bbb78a07ae584df1eaf40f83ec67d7ed8ca85046e7e638ca374815'; /* 9352133 과 동일 블롭 */

/* ---------------- vm 로더 (브라우저 window 흉내 · DOM/WebGL 0) ---------------- */
function makeWindow(extra) {
  const win = { CPL: {}, navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36' } };
  if (extra) for (const k of Object.keys(extra)) win[k] = extra[k];
  return win;
}
function makeSandbox(win) {
  const sb = { window: win, console, Date, Math, Object, Array, String, Number, isFinite, Set, WeakSet, WeakMap, performance: { now: () => 0 } };
  vm.createContext(sb);
  return sb;
}
function runIn(sb, src, filename) { vm.runInContext(src, sb, { filename: filename || 'src.js' }); return sb; }
function loadModule(win) {
  const w = win || makeWindow();
  const sb = makeSandbox(w);
  runIn(sb, MOD, 'js/petland-v153-perf-fixes.js');
  return { win: w, sb, PF: w.CPL.PERF_FIXES };
}
function loadMobilePerf(win) {
  const sb = makeSandbox(win);
  runIn(sb, MP_SRC, 'js/petland-v153-mobile-perf.js');
  return sb;
}

/* 소스에서 실제 함수 1개 추출 (중괄호 매칭 · 문자열/주석 건너뜀) */
function extractFunction(src, name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) return null;
  let i = src.indexOf('{', start);
  if (i < 0) return null;
  let depth = 0, q = null, line = false, block = false;
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '/' && n === '/') { line = true; i++; continue; }
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  return null;
}
/* 한 줄 식 추출: marker 뒤부터 줄 끝 ';' 앞까지 */
function extractLineExpr(src, marker) {
  const line = src.split('\n').find((l) => l.indexOf(marker) >= 0);
  if (!line) return null;
  let e = line.slice(line.indexOf(marker) + marker.length).trim();
  if (e.endsWith(';')) e = e.slice(0, -1).trim();
  return e;
}
/* 아쿠아 패치 식 평가: window(모듈 유/무) · _isMob · _dprBase · THREE 를 준비해 실제 식을 그대로 실행 */
const AQ_PERF_FIXES_FN = extractFunction(AQ, '_perfFixes');
function evalAquaExpr(win, expr, vars) {
  const sb = makeSandbox(win);
  sb.THREE = THREE;
  sb._isMob = !!(vars && vars._isMob);
  if (vars && vars._dprBase !== undefined) sb._dprBase = vars._dprBase;
  runIn(sb, AQ_PERF_FIXES_FN, 'aq._perfFixes');
  runIn(sb, '__out = ' + expr, 'aq.expr');
  return sb.__out;
}

/* ================================================================ [1] 구문 · 로드 순서 · 불변 */
section('[1] 구문 · index.html 로드 순서 · SAVE_KEY/SAVE_VERSION 불변 · 무접촉 해시');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-v153-perf-fixes.js', 'js/petland-v108-aqua3d.js', 'js/petland-arcade.js']) {
    const r = cp.spawnSync(process.execPath, ['--check', P(f)], { encoding: 'utf8' });
    if (r.status !== 0) { syn = false; msg += f + ': ' + String(r.stderr || '').slice(0, 160) + ' '; }
  }
  ok('node --check — perf-fixes · aqua3d · arcade 3파일', syn, msg);

  const iMP = HTML.indexOf('js/petland-v153-mobile-perf.js');
  const iPF = HTML.indexOf('js/petland-v153-perf-fixes.js');
  const iArc = HTML.indexOf('js/petland-arcade.js');
  ok('index.html 로드 순서 — mobile-perf → perf-fixes → arcade', iMP > 0 && iPF > iMP && iArc > iPF);
  ok('index.html 캐시버스터 ?v=167 · 각 1회',
    (HTML.match(/petland-v153-mobile-perf\.js\?v=167/g) || []).length === 1 &&
    (HTML.match(/petland-v153-perf-fixes\.js\?v=167/g) || []).length === 1);
  const icafe = HTML.indexOf('js/petland-cafe-3d.js');
  const after = [...HTML.slice(icafe + 1).matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
  /* v153 통합: v152 에서 cafe-3d 뒤에 dungeon-entrance + v152 6줄이 붙어 로드 목록이 7줄이 됐다 */
  const V152_TAIL = ['js/petland-v152-dungeon-entrance.js', 'js/petland-v152-sfx-juice.js', 'js/petland-v152-village-expand.js', 'js/petland-v152-myhome-visit.js', 'js/petland-v152-lastwar.js', 'js/petland-v152-fun-loop.js', 'js/petland-v152-landscape.js', 'js/petland-v161-char-anims.js', 'js/petland-v161-skill-icons.js', 'js/petland-v163-village-life.js']; /* v161 병렬4 2줄 · v163 병렬3 마을 생활감 1줄 추가 */
  ok('cafe-3d 이후 스크립트는 v152 꼬리 7줄(dungeon-entrance → sfx-juice → village-expand → myhome-visit → lastwar → fun-loop → landscape) — v152 로드순서 보존',
    JSON.stringify(after) === JSON.stringify(V152_TAIL), after);

  const CORE = read('js/petland-v96-core.js');
  const DATA = read('js/petland-data.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (core cube-pet-land-v37-save / 37 · data cube-pet-land-v24-save / 24)',
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) &&
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(DATA) && /D\.SAVE_VERSION\s*=\s*24\s*;/.test(DATA));
  ok('수정 3파일에 SAVE_KEY/SAVE_VERSION 대입 0',
    !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(MOD + AQ + ARC));

  const untouched = {
    /* v165 통합 기준 — world(v165 병렬1 잔여 2D Sprite → 로우폴리 3D) · lowspec·v143-story(캐시버스터 165 승격) 해시 갱신
       · data·v96-core 는 무접촉 유지 */
    /* v168 병렬 3 통합 기준 — world(결투장·카페 옛색감 소탕 · #69682) 해시 갱신 · lowspec·data·core·story 무접촉 유지 */
    'js/petland-world.js': '62554f3f7cd75867dc1361b1e4566ac5e212941548fd3eff738a2f6a79748fab',
    'js/petland-lowspec.js': '59db5217537c3fbf2d66b14440200b4237920fe2fe24c7cbc745b664301fad66',
    'js/petland-data.js': '7d75d704a51cf3edad59901fdf419a3f4665b6f6763b04ec29928920fb228308',
    'js/petland-v96-core.js': '7fbf79bfb5ffaec7873a2b7aaafdb2f8e27107a0604ccbe155f2175a4126330c',
    'js/petland-v143-story.js': '82d734f1014ff1bac72eef05bf1704e8cc86063830d6b8ffe1d81655214ebd0b'
  };
  const bad = [];
  for (const f of Object.keys(untouched)) if (sha(f) !== untouched[f]) bad.push(f);
  ok('5파일 해시 = v168 병렬 3 기준과 동일 (world·lowspec·data·core·story)', bad.length === 0, bad);
  ok('petland-v153-mobile-perf.js = 9352133 과 동일 블롭 (sha256)', sha('js/petland-v153-mobile-perf.js') === MOB_PERF_SHA);
  ok('petland-v153-mobile-perf.js 는 compileAsync 미사용 (r149 안전 규칙 유지)', !/\.compileAsync\s*\(/.test(MP_SRC));
}

/* ================================================================ [2] 모듈 API 표면 */
section('[2] window.CPL.PERF_FIXES · window.CPLPerfFixes API 표면 · 이중 로드 가드 · 예외 0');
{
  const { win, PF } = loadModule();
  ok('window.CPL.PERF_FIXES 존재 · ready · VERSION', !!PF && PF.ready === true && PF.VERSION === 'v153-perf-fixes-1');
  ok('window.CPLPerfFixes === window.CPL.PERF_FIXES 별칭', win.CPLPerfFixes === PF);
  const fns = ['isMobileDevice', 'dprCap', 'aquaRendererOptions', 'aquaShadowType', 'shadowMapSize', 'anisotropyCap', 'applyArcadeShadow', 'requestShadowUpdate', 'resetShadowState'];
  ok('필수 API 9종 함수', fns.every((k) => typeof PF[k] === 'function'), fns.filter((k) => typeof PF[k] !== 'function'));
  const T = PF.TUNE;
  ok('TUNE — DPR 1.75/2 · 그림자 512/1024 · aniso 4 · 250ms',
    T.MOBILE_DPR_CAP === 1.75 && T.DESKTOP_DPR_CAP === 2 && T.MOBILE_SHADOW_SIZE === 512 && T.DESKTOP_SHADOW_SIZE === 1024 && T.ANISO_CAP === 4 && T.SHADOW_MIN_INTERVAL_MS === 250, T);

  /* 이중 로드 가드 */
  const w2 = makeWindow(); const sb2 = makeSandbox(w2);
  runIn(sb2, MOD, 'perf-fixes#1'); const a = w2.CPL.PERF_FIXES;
  runIn(sb2, MOD, 'perf-fixes#2'); const b = w2.CPL.PERF_FIXES;
  ok('이중 로드 가드 — 같은 인스턴스 유지', a === b && a.ready === true && w2.CPLPerfFixes === a);

  /* 예외 0 */
  let threw = false;
  try {
    const w3 = makeWindow(); const m = loadModule(w3).PF;
    m.isMobileDevice(null); m.isMobileDevice(undefined); m.isMobileDevice('x');
    m.dprCap(); m.dprCap('abc', true); m.dprCap(-5, false); m.dprCap(NaN, true); m.dprCap(Infinity, false);
    m.aquaRendererOptions(); m.aquaRendererOptions(null);
    m.aquaShadowType(); m.aquaShadowType(null, true); m.aquaShadowType(THREE, undefined);
    m.shadowMapSize(); m.shadowMapSize('x');
    m.anisotropyCap(); m.anisotropyCap(null); m.anisotropyCap({ capabilities: { getMaxAnisotropy() { throw new Error('boom'); } } });
    m.applyArcadeShadow(); m.applyArcadeShadow(null); m.applyArcadeShadow({}); m.applyArcadeShadow({ shadowMap: {} }, 'high');
    m.applyArcadeShadow({ shadowMap: { autoUpdate: true } }, undefined, null);
    m.requestShadowUpdate(); m.requestShadowUpdate({}); m.requestShadowUpdate({ shadowMap: {} });
    m.resetShadowState();
  } catch (e) { threw = true; }
  ok('모든 API — null/누락/throw 렌더러에도 예외 0', !threw);
}

/* ================================================================ [3] 병목① 아쿠아3D */
section('[3] 병목① 아쿠아3D — preserveDrawingBuffer:false · 모바일 antialias off · PCF · 512/1024 · DPR 1.75/2 · readback 0');
{
  /* 정적 */
  ok('aqua3d: preserveDrawingBuffer: true 0곳', !/preserveDrawingBuffer\s*:\s*true/.test(AQ));
  ok('aqua3d: 생성자 — preserveDrawingBuffer: _aqOpts.preserveDrawingBuffer · antialias: _aqOpts.antialias',
    AQ.indexOf('renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: _aqOpts.antialias, alpha: _aqOpts.alpha, powerPreference: _aqOpts.powerPreference, preserveDrawingBuffer: _aqOpts.preserveDrawingBuffer });') >= 0);
  ok('aqua3d: antialias: true 하드코딩 0곳', !/antialias\s*:\s*true/.test(AQ));
  ok('aqua3d: 모듈 위임 + 인라인 폴백 — aquaRendererOptions · !_isMob · preserveDrawingBuffer: false',
    AQ.indexOf('pf.aquaRendererOptions(_isMob)') >= 0 && AQ.indexOf('antialias: !_isMob, alpha: false, powerPreference: \'high-performance\', preserveDrawingBuffer: false') >= 0);
  ok('aqua3d: shadowMap.type — aquaShadowType(THREE, _isMob) + 폴백 PCFShadowMap : PCFSoftShadowMap',
    AQ.indexOf('pf.aquaShadowType(THREE, _isMob)') >= 0 && AQ.indexOf('return _isMob ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;') >= 0);
  ok('aqua3d: 그림자 맵 — shadowMapSize(_isMob) + 폴백 _isMob ? 512 : 1024 · 1024 하드코딩 0',
    AQ.indexOf('pf.shadowMapSize(_isMob)') >= 0 && AQ.indexOf('return _isMob ? 512 : 1024;') >= 0 && AQ.indexOf('mapSize.set(_sms, _sms)') >= 0 && !/mapSize\.set\(1024, 1024\)/.test(AQ));
  ok('aqua3d: DPR — dprCap(_dprBase, _isMob) + 폴백 _isMob ? 1.75 : 2 (생성·프레임 리사이즈 2곳)',
    (AQ.match(/pf\.dprCap\(/g) || []).length >= 2 && (AQ.match(/_isMob \? 1\.75 : 2/g) || []).length >= 1 && (AQ.match(/_aquaIsMobile\(\) \? 1\.75 : 2/g) || []).length >= 1);

  /* 모듈 동작 */
  const { PF } = loadModule();
  const om = PF.aquaRendererOptions(true), od = PF.aquaRendererOptions(false);
  ok('aquaRendererOptions(true) = antialias false · preserveDrawingBuffer false · alpha false · high-performance',
    om.antialias === false && om.alpha === false && om.powerPreference === 'high-performance' && om.preserveDrawingBuffer === false, om);
  ok('aquaRendererOptions(false) = antialias true · preserveDrawingBuffer false',
    od.antialias === true && od.preserveDrawingBuffer === false && od.alpha === false, od);
  ok('dprCap — 모바일 2.25·3 → 1.75 · 데스크톱 2.25·3 → 2 · 1.5 유지 · 1.2 유지',
    near(PF.dprCap(3, true), 1.75) && near(PF.dprCap(2.25, true), 1.75) && near(PF.dprCap(3, false), 2) && near(PF.dprCap(2.25, false), 2) &&
    near(PF.dprCap(1.5, true), 1.5) && near(PF.dprCap(1.2, false), 1.2));
  ok('dprCap — 비정상 입력은 기기 상한(1.75 / 2)', near(PF.dprCap(NaN, true), 1.75) && near(PF.dprCap(undefined, false), 2) && near(PF.dprCap(-1, false), 2));
  ok('aquaShadowType — 모바일 THREE.PCFShadowMap(1) · 데스크톱 THREE.PCFSoftShadowMap(2)',
    PF.aquaShadowType(THREE, true) === THREE.PCFShadowMap && PF.aquaShadowType(THREE, true) === 1 &&
    PF.aquaShadowType(THREE, false) === THREE.PCFSoftShadowMap && PF.aquaShadowType(THREE, false) === 2);
  ok('aquaShadowType — THREE 누락 시 기본값 1 / 2', PF.aquaShadowType(null, true) === 1 && PF.aquaShadowType(null, false) === 2);
  ok('shadowMapSize — 모바일 512 · 데스크톱 1024', PF.shadowMapSize(true) === 512 && PF.shadowMapSize(false) === 1024);
  ok('isMobileDevice — W.isMobile 우선 · LOWSPEC 위임 · UA 폴백',
    PF.isMobileDevice({ isMobile: true }) === true && PF.isMobileDevice({ isMobile: false }) === false &&
    (() => { const w = makeWindow({ CPL_LOWSPEC: { _internals: { isMobileDevice: () => true } } }); return loadModule(w).PF.isMobileDevice(null) === true; })() &&
    loadModule(makeWindow({ navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148' } })).PF.isMobileDevice(null) === true &&
    loadModule(makeWindow()).PF.isMobileDevice(null) === false);

  /* 실제 패치 소스 식을 그대로 추출해 실행 */
  const aqOptsExpr = extractLineExpr(AQ, 'const _aqOpts = ');
  const dprExpr = extractLineExpr(AQ, 'const dpr = ');
  const smsExpr = (AQ.split('\n').find((l) => l.indexOf('const _sms = ') >= 0) || '').match(/const _sms = (\(function\(\)[\s\S]*?\}\)\(\));/);
  const sTypeExpr = (AQ.split('\n').find((l) => l.indexOf('renderer.shadowMap.type = (function()') >= 0) || '').match(/renderer\.shadowMap\.type = (\(function\(\)[\s\S]*?\}\)\(\));/);
  ok('aqua3d 소스 식 4개 추출 (_aqOpts · dpr · _sms · shadowMap.type)', !!aqOptsExpr && !!dprExpr && !!smsExpr && !!sTypeExpr);

  for (const withMod of [true, false]) {
    const win = withMod ? makeWindow() : makeWindow({ CPL: undefined });
    if (withMod) loadModule(win);
    const mobO = evalAquaExpr(win, aqOptsExpr, { _isMob: true });
    const deskO = evalAquaExpr(win, aqOptsExpr, { _isMob: false });
    ok('실제 _aqOpts 식 (' + (withMod ? '모듈 위임' : '인라인 폴백') + ') — 모바일 antialias false · preserveDrawingBuffer false / 데스크톱 antialias true',
      mobO.antialias === false && mobO.preserveDrawingBuffer === false && deskO.antialias === true && deskO.preserveDrawingBuffer === false, { mobO, deskO });
    const mobD = evalAquaExpr(win, dprExpr, { _isMob: true, _dprBase: 2.25 });
    const deskD = evalAquaExpr(win, dprExpr, { _isMob: false, _dprBase: 2.25 });
    ok('실제 dpr 식 (' + (withMod ? '모듈 위임' : '인라인 폴백') + ') — 2.25 → 모바일 1.75 · 데스크톱 2',
      near(mobD, 1.75) && near(deskD, 2), [mobD, deskD]);
    if (smsExpr) {
      ok('실제 _sms 식 (' + (withMod ? '모듈 위임' : '인라인 폴백') + ') — 모바일 512 · 데스크톱 1024',
        evalAquaExpr(win, smsExpr[1], { _isMob: true }) === 512 && evalAquaExpr(win, smsExpr[1], { _isMob: false }) === 1024);
    }
    if (sTypeExpr) {
      ok('실제 shadowMap.type 식 (' + (withMod ? '모듈 위임' : '인라인 폴백') + ') — 모바일 1(PCF) · 데스크톱 2(PCFSoft)',
        evalAquaExpr(win, sTypeExpr[1], { _isMob: true }) === 1 && evalAquaExpr(win, sTypeExpr[1], { _isMob: false }) === 2);
    }
  }

  /* WebGL readback 0 */
  const RB = /toDataURL|toBlob|readPixels|getImageData/;
  ok('aqua3d 소스 자체에 WebGL readback API(toDataURL·toBlob·readPixels·getImageData) 0곳', !RB.test(AQ), (AQ.match(new RegExp(RB.source, 'g')) || []).length);
  const scripts = [...HTML.matchAll(/<script[^>]*src="(js\/[^"]+)"/g)].map((m) => m[1].split('?')[0]);
  const rbHits = [], pdbTrue = [];
  for (const rel of scripts) {
    if (!fs.existsSync(P(rel))) continue;
    for (const ln of read(rel).split('\n')) {
      if (RB.test(ln) && /aq3d|A3\.canvas|aqua3d/i.test(ln)) rbHits.push(rel);
      if (/preserveDrawingBuffer\s*:\s*true/.test(ln)) pdbTrue.push(rel);
    }
  }
  ok('로드 스크립트 ' + scripts.length + '개 전수 — 아쿠아3D 캔버스 readback 0곳 (preserveDrawingBuffer:false 안전)', rbHits.length === 0, rbHits.slice(0, 5));
  ok('로드 스크립트 전수 — preserveDrawingBuffer: true 0곳', pdbTrue.length === 0, pdbTrue.slice(0, 5));
}

/* ================================================================ [4] 병목② anisotropy */
section('[4] 병목② anisotropy 8 하드코딩 0 → Math.min(4, maxAniso) · arcade 2곳');
{
  ok('arcade: anisotropy = 8 하드코딩 0곳', !/anisotropy\s*=\s*8\b/.test(ARC));
  ok('arcade: t.anisotropy = arAnisoCap() 2곳 (rushRewardTex · rushBombTex)',
    (ARC.match(/t\.anisotropy = arAnisoCap\(\);/g) || []).length === 2 && ARC.indexOf('function rushRewardTex') >= 0 && ARC.indexOf('function rushBombTex') >= 0);
  const lines = ARC.split('\n').filter((l) => l.indexOf('t.anisotropy = arAnisoCap();') >= 0);
  ok('arcade: arAnisoCap 2줄 모두 CanvasTexture + sRGBEncoding 유지 (기능 회귀 0)',
    lines.length === 2 && lines.every((l) => l.indexOf('new THREE.CanvasTexture(c)') >= 0 && l.indexOf('t.encoding = THREE.sRGBEncoding') >= 0));
  ok('arcade: 헬퍼 — 위임 + 폴백 Math.min(4, maxAniso) · getMaxAnisotropy 유무 확인',
    ARC.indexOf('pf.anisotropyCap(W.renderer)') >= 0 && ARC.indexOf('Math.min(4, maxAniso)') >= 0 && ARC.indexOf('typeof rr.capabilities.getMaxAnisotropy === \'function\'') >= 0);

  const { PF } = loadModule();
  ok('anisotropyCap — 16→4 · 8→4 · 4→4 · 2→2 · 1→1',
    PF.anisotropyCap({ capabilities: { getMaxAnisotropy: () => 16 } }) === 4 &&
    PF.anisotropyCap({ capabilities: { getMaxAnisotropy: () => 8 } }) === 4 &&
    PF.anisotropyCap({ capabilities: { getMaxAnisotropy: () => 4 } }) === 4 &&
    PF.anisotropyCap({ capabilities: { getMaxAnisotropy: () => 2 } }) === 2 &&
    PF.anisotropyCap({ capabilities: { getMaxAnisotropy: () => 1 } }) === 1);
  ok('anisotropyCap — 0·누락·capabilities 없음·throw → 4 (getMaxAnisotropy?.() || 4)',
    PF.anisotropyCap({ capabilities: { getMaxAnisotropy: () => 0 } }) === 4 &&
    PF.anisotropyCap({ capabilities: {} }) === 4 &&
    PF.anisotropyCap({}) === 4 &&
    PF.anisotropyCap({ capabilities: { getMaxAnisotropy: () => { throw new Error('x'); } } }) === 4);

  /* 실제 arcade 소스 함수를 추출해 실행 */
  const pfFn = extractFunction(ARC, '_pfFixes');
  const anisoFn = extractFunction(ARC, 'arAnisoCap');
  ok('arcade 소스 함수 _pfFixes · arAnisoCap 추출', !!pfFn && !!anisoFn);
  function evalAniso(withMod, rr) {
    const win = withMod ? makeWindow() : makeWindow({ CPL: undefined });
    if (withMod) loadModule(win);
    const sb = makeSandbox(win);
    sb.W = { renderer: rr };
    runIn(sb, pfFn, 'arc._pfFixes');
    runIn(sb, anisoFn, 'arc.arAnisoCap');
    runIn(sb, '__a = arAnisoCap();', 'arc.call');
    return sb.__a;
  }
  ok('실제 arAnisoCap 식 (모듈 위임) — renderer 16→4 · 2→2 · 없음→4',
    evalAniso(true, { capabilities: { getMaxAnisotropy: () => 16 } }) === 4 &&
    evalAniso(true, { capabilities: { getMaxAnisotropy: () => 2 } }) === 2 &&
    evalAniso(true, null) === 4);
  ok('실제 arAnisoCap 식 (인라인 폴백) — renderer 16→4 · 2→2 · 없음→4 · throw→4',
    evalAniso(false, { capabilities: { getMaxAnisotropy: () => 16 } }) === 4 &&
    evalAniso(false, { capabilities: { getMaxAnisotropy: () => 2 } }) === 2 &&
    evalAniso(false, null) === 4 &&
    evalAniso(false, { capabilities: { getMaxAnisotropy: () => { throw new Error('x'); } } }) === 4);
}

/* ================================================================ [5] 병목③ 아케이드 그림자 */
section('[5] 병목③ 아케이드 그림자 — 매 프레임 autoUpdate=true 0 · 모바일/low·ultra autoUpdate=false + 4Hz 1회성 needsUpdate · 데스크톱 유지');
{
  ok('arcade: shadowMap.autoUpdate = true 문자열 0곳', ARC.indexOf('shadowMap.autoUpdate = true') < 0);
  const arcCalls = ARC.match(/arArcadeShadow\(rr, W\.quality\)/g) || [];
  ok('arcade: arArcadeShadow(rr, W.quality) 2곳', arcCalls.length === 2);
  const uaLines = ARC.split('\n').filter((l) => l.indexOf('arArcadeShadow(rr, W.quality)') >= 0);
  ok('arcade: rush 줄(W.quality !== \'low\') · survival 줄(W.quality !== \'low\' && !== \'ultra\') — 기존 등급 게이트 유지',
    uaLines.length === 2 && uaLines[0].indexOf("AR.active === 'rush'") >= 0 && uaLines[0].indexOf("W.quality !== 'low'") >= 0 &&
    uaLines[1].indexOf("AR.active === 'survival'") >= 0 && uaLines[1].indexOf("W.quality !== 'low' && W.quality !== 'ultra'") >= 0);
  ok('arcade: 헬퍼 — 모듈 위임 + 폴백 autoUpdate=false · PCF(1) · 250ms 스로틀',
    ARC.indexOf('pf.applyArcadeShadow(rr, quality') >= 0 && ARC.indexOf('sm.autoUpdate = false') >= 0 && ARC.indexOf('sm.type = 1') >= 0 && ARC.indexOf('>= 250') >= 0);

  const { PF } = loadModule();
  const mkRR = () => { const sm = { enabled: true, autoUpdate: true, needsUpdate: false, type: 2 }; return { sm, rr: { shadowMap: sm } }; };

  /* 인라인 폴백: 모바일 high */
  const a = mkRR();
  let o = PF.applyArcadeShadow(a.rr, 'high', { mobile: true, t: 1000, now: 1000 });
  ok('모바일 high 첫 호출 — throttled · autoUpdate false · PCF(1) · needsUpdate true 1회 요청 · via inline',
    o.ok && o.throttled && a.sm.autoUpdate === false && a.sm.type === 1 && a.sm.needsUpdate === true && o.requested === true && o.via === 'inline', o);
  a.sm.needsUpdate = false;
  o = PF.applyArcadeShadow(a.rr, 'high', { mobile: true, t: 1016, now: 1016 });
  ok('모바일 high +16ms — 요청 0 · autoUpdate false 유지 · needsUpdate 0', o.requested === false && a.sm.needsUpdate === false && a.sm.autoUpdate === false, o);
  o = PF.applyArcadeShadow(a.rr, 'high', { mobile: true, t: 1249, now: 1249 });
  ok('모바일 high +249ms — 아직 요청 0 (250ms 미만)', o.requested === false && a.sm.needsUpdate === false);
  o = PF.applyArcadeShadow(a.rr, 'high', { mobile: true, t: 1250, now: 1250 });
  ok('모바일 high +250ms — 1회성 needsUpdate 요청', o.requested === true && a.sm.needsUpdate === true);

  /* 60프레임(1초) 루프 — 요청 4~5회 · autoUpdate true 0회 */
  const b = mkRR(); let req = 0, sawAutoTrue = false;
  for (let i = 0; i < 60; i++) {
    const t = 5000 + i * (1000 / 60);
    const r = PF.applyArcadeShadow(b.rr, 'high', { mobile: true, t, now: t });
    if (r.requested) req++;
    if (b.sm.autoUpdate !== false) sawAutoTrue = true;
    b.sm.needsUpdate = false; /* renderer 가 shadow pass 후 내려놓는 것과 동일 */
  }
  ok('모바일 60프레임(1초) — needsUpdate 요청 4~5회 (60 → 약 4Hz · 최대 15분의 1)', req >= 4 && req <= 5, req);
  ok('모바일 60프레임 — autoUpdate 가 true 로 되돌아간 프레임 0 · type PCF 유지', !sawAutoTrue && b.sm.type === 1);

  /* 데스크톱 high — 기존 유지(autoUpdate true) · 모바일에서 바뀐 타입 원복 */
  let od = PF.applyArcadeShadow(a.rr, 'high', { mobile: false, t: 3000, now: 3000 });
  ok('데스크톱 high 복귀 — autoUpdate true · 원래 타입 PCFSoft(2) 원복 · throttled false',
    od.ok && od.throttled === false && a.sm.autoUpdate === true && a.sm.type === 2 && od.via === 'desktop', od);
  const c = mkRR();
  od = PF.applyArcadeShadow(c.rr, 'high', { mobile: false, t: 0, now: 0 });
  ok('데스크톱 high 첫 호출 — autoUpdate true (기존 동작 유지) · type 2 유지', od.autoUpdate === true && c.sm.autoUpdate === true && c.sm.type === 2 && od.requested === false);
  const d = mkRR();
  od = PF.applyArcadeShadow(d.rr, 'mid', { mobile: false, t: 0, now: 0 });
  ok('데스크톱 mid — autoUpdate true (기존 동작 유지)', od.autoUpdate === true && d.sm.autoUpdate === true);

  /* desktop low · ultra → 스로틀 */
  for (const q of ['low', 'ultra']) {
    const e = mkRR();
    const r = PF.applyArcadeShadow(e.rr, q, { mobile: false, t: 100, now: 100 });
    ok('데스크톱 ' + q + ' — throttled · autoUpdate false · PCF(1) · 첫 needsUpdate', r.throttled === true && e.sm.autoUpdate === false && e.sm.type === 1 && e.sm.needsUpdate === true && r.requested === true, r);
  }

  /* requestShadowUpdate 직접 — autoUpdate true 면 false */
  const f = mkRR();
  ok('requestShadowUpdate — autoUpdate true 면 요청 불필요(false)', PF.requestShadowUpdate(f.rr, 1000) === false && f.sm.needsUpdate === false);
  f.sm.autoUpdate = false;
  ok('requestShadowUpdate — autoUpdate false → 250ms 스로틀 (true → +100 false → +250 true)',
    PF.requestShadowUpdate(f.rr, 1000) === true && PF.requestShadowUpdate(f.rr, 1100) === false && PF.requestShadowUpdate(f.rr, 1250) === true);

  /* 실제 arcade 허브 함수(arArcadeShadow) 인라인 폴백 실행 */
  const pfFn = extractFunction(ARC, '_pfFixes');
  const shFn = extractFunction(ARC, 'arArcadeShadow');
  const g = mkRR();
  {
    const win = makeWindow({ CPL: undefined });
    const sb = makeSandbox(win);
    sb.W = { isMobile: true, renderer: g.rr };
    sb.performance = { now: () => 4000 };
    runIn(sb, 'let _arShLastAt = -1e9;', 'arc.state');
    runIn(sb, pfFn, 'arc._pfFixes');
    runIn(sb, shFn, 'arc.arArcadeShadow');
    runIn(sb, 'arArcadeShadow(W.renderer, "high");', 'arc.call');
    ok('실제 arArcadeShadow 식(인라인 폴백 · 모바일) — autoUpdate false · PCF(1) · needsUpdate true',
      g.sm.autoUpdate === false && g.sm.type === 1 && g.sm.needsUpdate === true, g.sm);
  }
}

/* ================================================================ [6] MobilePerf 연동 */
section('[6] 병목⑤ 기존 petland-v153-mobile-perf.js(9352133) 연동 — 정책 1회 · requestShadowUpdate 4Hz 위임 · 복귀');
{
  function makeMpEnv() {
    const win = makeWindow();
    win.CPL.W = { isMobile: true };
    const sb = loadMobilePerf(win);
    runIn(sb, MOD, 'js/petland-v153-perf-fixes.js');
    return { win, sb, mp: win.MobilePerf, PF: win.CPL.PERF_FIXES };
  }
  {
    const { win, mp, PF } = makeMpEnv();
    ok('MobilePerf 로드 + CPL.MOBILE_PERF 별칭 · PERF_FIXES 공존', !!mp && mp.ready === true && win.CPL.MOBILE_PERF === mp && PF.ready === true);
    let policyCalls = 0; const origPolicy = mp.applyShadowPolicy;
    mp.applyShadowPolicy = function (r, t, o) { policyCalls++; return origPolicy(r, t, o); };
    const sm = { enabled: true, autoUpdate: true, needsUpdate: false, type: 2 };
    const rr = { shadowMap: sm };
    let req = 0, updates = 0, viaSet = {}, sawAutoTrue = false;
    for (let i = 0; i < 60; i++) {
      const t = 1000 + i * (1000 / 60);
      const r = PF.applyArcadeShadow(rr, 'high', { mobile: true, t, now: t });
      if (r.requested) req++;
      if (r.needsUpdate) updates++;   /* 정책 첫 적용(1회) + requestShadowUpdate(4Hz) = 실제 shadow pass 갱신 횟수 */
      if (r.via) viaSet[r.via] = (viaSet[r.via] || 0) + 1;
      if (sm.autoUpdate !== false) sawAutoTrue = true;
      sm.needsUpdate = false;
    }
    ok('MobilePerf 위임 — 60프레임 동안 applyShadowPolicy 호출 1회만 (매 프레임 금지)', policyCalls === 1, policyCalls);
    ok('MobilePerf 위임 — 1초간 그림자 갱신 4~5회 (첫 정책 1 + 4Hz 스로틀 3~4 · 60회 → 최대 15분의 1) · via mobile-perf',
      updates >= 4 && updates <= 5 && req >= 3 && req <= 4 && (viaSet['mobile-perf'] || 0) === 60, { updates, req, viaSet });
    ok('MobilePerf 위임 — autoUpdate false 유지 · type PCF(1) · autoUpdate true 프레임 0', !sawAutoTrue && sm.autoUpdate === false && sm.type === 1);
    const od = PF.applyArcadeShadow(rr, 'high', { mobile: false, t: 5000, now: 5000 });
    ok('데스크톱 복귀 — applyShadowPolicy 2회째(복원) · autoUpdate true · type PCFSoft(2) 원복 · via desktop',
      policyCalls === 2 && sm.autoUpdate === true && sm.type === 2 && od.via === 'desktop', { policyCalls, sm, od });
    /* MobilePerf 자체 계측 기능 무손상 */
    mp.reset();
    const rend = { info: { render: { calls: 10, triangles: 100, points: 0, lines: 0 }, memory: { geometries: 1, textures: 1 }, programs: [] } };
    mp.sample(rend, 0); mp.sample(rend, 16.5);
    const rep = mp.report();
    ok('MobilePerf 자체 기능 무손상 — sample/report (16.5ms 1표본)', rep.frames === 1 && near(rep.lastMs, 16.5), rep);
  }
  {
    /* 데스크톱 + MobilePerf — mid 는 기존 자동 갱신 유지(우리 정책은 mobile/low·ultra 만 스로틀) */
    const win = makeWindow(); win.CPL.W = { isMobile: false };
    const sb = loadMobilePerf(win);
    runIn(sb, MOD, 'perf-fixes');
    const PF = win.CPL.PERF_FIXES;
    const sm = { enabled: true, autoUpdate: true, needsUpdate: false, type: 2 };
    const od = PF.applyArcadeShadow({ shadowMap: sm }, 'mid', { mobile: false, t: 0, now: 0 });
    ok('MobilePerf 공존 · 데스크톱 mid — autoUpdate true 유지 (정책 과적용 0)', od.autoUpdate === true && sm.autoUpdate === true && sm.type === 2);
  }
}

/* ================================================================ [7] 회귀 0 · 문서 */
section('[7] 기존 테스트 11종 실행 PASS · docs/V153-PERF-FIXES.md 전/후 표');
{
  const EXISTING = ['v144-mobile-60fps', 'v149-lowspec-phase2', 'v150-core-gameplay-perf', 'v151-sv-polish', 'v151-cafe-fix',
    'v152-village-safezone-bgm', 'v152-dungeon-entrance', 'v146-aqua-rush-fix', 'v148-aqua-bottom-rank', 'v151-graphics-armor-ui', 'v151-dungeon-overhaul'];
  const bad = [];
  for (const n of EXISTING) {
    const r = cp.spawnSync(process.execPath, [P('tests/' + n + '.test.js')], { encoding: 'utf8', timeout: 60000 });
    const out = (r.stdout || '') + (r.stderr || '');
    if (r.status !== 0 || /FAIL\s+[1-9]/.test(out)) bad.push(n + '(exit=' + r.status + ')');
  }
  ok('기존 테스트 11종 PASS (v144 모바일60fps · v149 lowspec · v150 코어성능 · v151 sv/cafe/armor/dungeon · v152 · v146/v148 아쿠아)', bad.length === 0, bad);

  ok('docs/V153-PERF-FIXES.md 존재 · Top 5 전/후 비교표(①~⑤) · MobilePerf 연동 절',
    fs.existsSync(P('docs/V153-PERF-FIXES.md')) && (() => {
      const doc = read('docs/V153-PERF-FIXES.md');
      return ['①', '②', '③', '④', '⑤'].every((c) => doc.indexOf('| ' + c + ' |') >= 0) && doc.indexOf('MobilePerf') >= 0 && doc.indexOf('수정 전') >= 0 && doc.indexOf('수정 후') >= 0;
    })());
  ok('docs/V153-MOBILE-OPTIMIZATION.md (병렬 4 · 9352133) 동봉 — 참고 문서 링크 유효',
    fs.existsSync(P('docs/V153-MOBILE-OPTIMIZATION.md')) && read('docs/V153-MOBILE-OPTIMIZATION.md').indexOf('병목 Top 5') >= 0);
}

console.log('\n============================================================');
console.log('  v153 PERF FIXES TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('  FAILS:'); FAILS.forEach((f) => console.log('   - ' + f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
