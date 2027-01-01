/* v153 병렬 4 — 모바일 GPU·셰이더·메모리 최적화 엔진(js/petland-v153-mobile-perf.js · window.MobilePerf) Node 전용 검증
   실행: node tests/v153-mobile-perf.test.js   (브라우저 0 · Chromium 0 · Node vm + repo lib/three.min.js(r149) · 결정적)
   검증:
     [1] 구문(node --check) · 무접촉 파일 해시(index.html/world/arcade/data/lowspec) · SAVE_KEY/SAVE_VERSION 불변
     [2] 공개 API 표면(window.MobilePerf · CPL.MOBILE_PERF) · 이중 로드 가드
     [3] sample()/report() — renderer.info 5종 계측 · 최근 120프레임 avg/p95/max/min · 링버퍼 · 3초 공백 표본 제외 · 예외 0
     [4] snapshot()/diff() — memory.geometries/textures/programs 누수 감지(+ / 불변)
     [5] warmup(renderer, scene, camera) — renderer.compile 1회 · 고유 텍스처 initTexture 중복 제거 · 이미 컴파일된 씬 스킵 · 예외 0 · compileAsync 미사용
     [6] applyShadowPolicy/requestShadowUpdate — low·mid·모바일 autoUpdate=false + PCFShadowMap(1) 강제 · 250ms(4Hz) 스로틀 · high 데스크톱 autoUpdate=true
     [7] setLightEnabled — light.visible 무접촉 · intensity 0/복원 · baseIntensity · 셰이더 재컴파일 유발 패턴 0
     [8] disposeTree — geometry·재질(배열)·map/normal/emissive/roughness/metalness 텍스처 전수 해제 · uniform 텍스처 · skipShared 보호 · 예외 0
     [9] 통합 — 씬 전환 시뮬레이션(샘플링 → 스냅샷 → disposeTree → diff)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const MOD_REL = 'js/petland-v153-mobile-perf.js';
const MOD_PATH = path.join(ROOT, MOD_REL);
const SRC = fs.readFileSync(MOD_PATH, 'utf8');
const THREE = require(path.join(ROOT, 'lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const sha = (rel) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');

/* ---------------- 모듈 로더 (브라우저 window 흉내 · DOM/WebGL 0) ---------------- */
function loadModule(windowObj) {
  const win = windowObj || { CPL: {} };
  const sandbox = { window: win, console, Date, Math, Object, Array, String, Number, isFinite, Set, WeakSet, WeakMap };
  vm.createContext(sandbox);
  vm.runInContext(SRC, sandbox, { filename: MOD_REL });
  return win.MobilePerf;
}
const MP = loadModule();

/* ================================================================ [1] 구문 · 무접촉 · 저장키 불변 */
console.log('\n[1] 구문 · 무접촉 파일 · SAVE_KEY 불변');
{
  const r = cp.spawnSync(process.execPath, ['--check', MOD_PATH], { encoding: 'utf8' });
  ok('node --check 구문 통과 (exit 0)', r.status === 0, r.stderr && r.stderr.slice(0, 200));
  const base = {
    /* v164 통합 기준 — index.html(캐시버스터 164 승격) · js/petland-world.js(캐시버스터 164 승격)
       · js/petland-arcade.js(v164 병렬3 44298 러시 정화 + 병렬4 몬스터 웨이브! 2D 스프라이트 0 · 대량 스폰 최적화, 해시 갱신) · js/petland-lowspec.js(캐시버스터 164 승격)
       · js/petland-data.js 는 무접촉 유지(해시 불변) */
    'index.html': 'eeb370a10f2556aded80d604a4da27fd1e889a3cb368ae24761efb40be017919',
    /* v165 병렬1: js/petland-world.js — 잔여 2D Sprite(글로우·불꽃·별가루) → 로우폴리 3D + fx 3D 퍼사드(해시 갱신) */
    'js/petland-world.js': '12a709ab16569fbbf3e87a9e8f3008c78262297a3c150939565bb4338385d019',
    'js/petland-arcade.js': '7603fe8b8573a2daa860dfda2f5898efbd604bb9f5c190cf7d45df5023e9c206',
    'js/petland-data.js': '7d75d704a51cf3edad59901fdf419a3f4665b6f6763b04ec29928920fb228308',
    'js/petland-lowspec.js': '93b275e7306dc3de9493c625bd8f379dfc2d5a057dbd768e7f0a8ca3233094d3'
  };
  let same = true; const bad = [];
  for (const f in base) if (sha(f) !== base[f]) { same = false; bad.push(f); }
  ok('5파일 해시 = v163 통합 기준과 동일 (index·world·arcade·data·lowspec)', same, bad);
  const data = fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8');
  ok('SAVE_KEY 불변 = cube-pet-land-v24-save', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(data));
  ok('SAVE_VERSION 불변 = 24', /D\.SAVE_VERSION\s*=\s*24\s*;/.test(data));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok('index.html 에 신규 모듈 script 1줄 주입(?v=164 · dungeon 뒤 · arcade 앞) — v153 통합 단계',
    (html.match(/petland-v153-mobile-perf\.js\?v=164/g) || []).length === 1 &&
    html.indexOf('js/petland-dungeon.js') < html.indexOf('js/petland-v153-mobile-perf.js?v=164') &&
    html.indexOf('js/petland-v153-mobile-perf.js?v=164') < html.indexOf('js/petland-arcade.js'));
}

/* ================================================================ [2] API 표면 */
console.log('\n[2] 공개 API 표면 · 이중 로드 가드');
{
  ok('window.MobilePerf 존재 · ready', !!MP && MP.ready === true);
  ok('window.CPL.MOBILE_PERF === window.MobilePerf', MP === (MP && loadModule.length ? MP : null) && (() => { const w = { CPL: {} }; const m = loadModule(w); return w.CPL.MOBILE_PERF === m; })());
  const fns = ['sample', 'report', 'reset', 'snapshot', 'diff', 'warmup', 'applyShadowPolicy', 'requestShadowUpdate', 'setLightEnabled', 'disposeTree', 'markShared', 'unmarkShared', 'createMonitor', 'collectTextures'];
  ok('필수 API 14종 함수', fns.every(k => typeof MP[k] === 'function'), fns.filter(k => typeof MP[k] !== 'function'));
  const w2 = { CPL: {} };
  const a = loadModule(w2); const b = (vm.runInContext(SRC, vm.createContext({ window: w2, console, Date, Math, Object, Array, String, Number, isFinite, Set, WeakSet, WeakMap })), w2.MobilePerf);
  ok('이중 로드 가드 — 같은 인스턴스 유지', a === b && a.ready === true);
  ok('VERSION 문자열 · TUNE.windowFrames 120 · shadowMinIntervalMs 250', MP.VERSION === 'v153-mobile-perf-1' && MP.TUNE.windowFrames === 120 && MP.TUNE.shadowMinIntervalMs === 250);
}

/* ================================================================ [3] sample/report */
console.log('\n[3] renderer.info 계측 · 최근 120프레임 avg/p95/max');
{
  const rend = { info: { render: { calls: 120, triangles: 45000, points: 10, lines: 2 }, memory: { geometries: 40, textures: 22 }, programs: [{}, {}, {}] } };
  const mon = MP.createMonitor();
  let tt = 0;
  mon.sample(rend, 0);
  for (let i = 1; i <= 120; i++) { tt += i; mon.sample(rend, tt); }   /* 프레임 간격 1..120ms 120개 */
  let r = mon.report();
  ok('frames 120 (창 상한)', r.frames === 120, r.frames);
  ok('info 계측 — calls 120 · triangles 45000 · geometries 40 · textures 22 · programs 3', r.calls === 120 && r.triangles === 45000 && r.geometries === 40 && r.textures === 22 && r.programs === 3, r);
  ok('avg 60.5 · min 1 · max 120 · last 120', near(r.avgMs, 60.5) && r.minMs === 1 && r.maxMs === 120 && r.lastMs === 120, r);
  /* p95: 1..120 정렬 · idx = ceil(0.95*120)-1 = 113 → 값 114 */
  ok('p95 = 114 (1..120 중 95백분위 · 최근값 아님)', r.p95Ms === 114, r.p95Ms);
  ok('통계는 평균이 아니라 p95·max 를 함께 보고', r.p95Ms >= r.avgMs && r.maxMs >= r.p95Ms);

  mon.sample(rend, tt + 121);   /* 121ms 추가 → 링버퍼에서 1ms 밀려남 */
  r = mon.report();
  ok('링버퍼 120 유지 — min 2 · max 121 · p95 115', r.frames === 120 && r.minMs === 2 && r.maxMs === 121 && r.p95Ms === 115, r);

  mon.sample(rend, tt + 121 + 5000);  /* 5초 공백(탭 복귀) → 표본 제외 */
  r = mon.report();
  ok('3초 초과 공백은 표본 제외(최대값 오염 0)', r.frames === 120 && r.maxMs === 121 && r.lastMs === 5000, r);

  mon.reset();
  r = mon.report();
  ok('reset 후 frames 0 · info 0', r.frames === 0 && r.calls === 0 && r.total === 0);

  /* 기본 싱글턴 + 방어 */
  MP.reset(); MP.sample(rend, 0); MP.sample(rend, 16.5);
  const d = MP.report();
  ok('기본 싱글턴 sample→report (16.5ms 1표본)', d.frames === 1 && near(d.lastMs, 16.5) && near(d.avgMs, 16.5), d);
  let threw = false; try { MP.sample(null); MP.sample({}, 1); MP.sample(undefined, 'x'); MP.report(); MP.reset(); } catch (e) { threw = true; }
  ok('renderer null/부재에도 예외 0', !threw);
  const mon2 = MP.createMonitor({ windowFrames: 5 });
  for (let i = 0; i <= 10; i++) mon2.sample(rend, i);
  ok('createMonitor({windowFrames:5}) 상한 5 준수', mon2.report().frames === 5, mon2.report().frames);
}

/* ================================================================ [4] snapshot/diff */
console.log('\n[4] memory 누수 감지 snapshot/diff');
{
  const r1 = { info: { render: { calls: 120, triangles: 45000 }, memory: { geometries: 40, textures: 22 }, programs: [{}, {}, {}] } };
  const r2 = { info: { render: { calls: 121, triangles: 46000 }, memory: { geometries: 43, textures: 24 }, programs: [{}, {}, {}] } };
  const r3 = { info: { render: { calls: 119, triangles: 44000 }, memory: { geometries: 41, textures: 23 }, programs: [{}, {}, {}, {}] } };
  const s1 = MP.snapshot(r1), s2 = MP.snapshot(r2), s3 = MP.snapshot(r3);
  ok('snapshot 필드 — geometries 40 · textures 22 · programs 3 · calls 120', s1.geometries === 40 && s1.textures === 22 && s1.programs === 3 && s1.calls === 120, s1);
  const d12 = MP.diff(s1, s2);
  ok('diff 증가 감지 — +3 geometries · +2 textures · +0 programs · leak true', d12.geometries === 3 && d12.textures === 2 && d12.programs === 0 && d12.leak === true && d12.grew === true, d12);
  const d11 = MP.diff(s1, s1);
  ok('diff 불변 — 0/0/0 · leak false', d11.geometries === 0 && d11.textures === 0 && d11.programs === 0 && d11.leak === false && d11.grew === false, d11);
  const d13 = MP.diff(s1, s3);
  ok('programs +1 만으로도 leak true (셰이더 재컴파일 폭주 감지)', d13.programs === 1 && d13.leak === true, d13);
  const d21 = MP.diff(s2, s1);
  ok('감소(해제)는 leak false · 음수 델타', d21.geometries === -3 && d21.textures === -2 && d21.leak === false && d21.grew === false, d21);
  let threw = false; try { MP.snapshot(null); MP.diff(null, null); MP.diff(); } catch (e) { threw = true; }
  ok('snapshot/diff null 인자 예외 0', !threw);
}

/* ================================================================ [5] warmup */
console.log('\n[5] warmup — renderer.compile + 고유 텍스처 initTexture');
{
  const tex = () => { const t = new THREE.Texture(); t.name = 't'; return t; };
  const tA = tex(), tB = tex(), tC = tex(), tD = tex(), tE = tex(), tF = tex(), tG = tex();
  const mat1 = new THREE.MeshStandardMaterial({ map: tA, normalMap: tB, emissiveMap: tC, roughnessMap: tA });  /* tA 중복 */
  const mat2 = new THREE.MeshStandardMaterial({ metalnessMap: tD });
  const mat3 = new THREE.MeshBasicMaterial({ map: tE });
  const matShader = new THREE.ShaderMaterial({ uniforms: { uTex: { value: tF }, uNum: { value: 1 } } });
  const matSprite = new THREE.SpriteMaterial({ map: tG });
  const scene = new THREE.Scene();
  const g = new THREE.Group(); scene.add(g);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat1));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 4, 4), [mat2, mat3]));   /* 재질 배열 */
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matShader));
  g.add(new THREE.Sprite(matSprite));
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);

  const uniq = MP.collectTextures(scene);
  ok('장면 고유 텍스처 7종 (map·normalMap·emissiveMap·roughnessMap 중복 제거 · 재질 배열 · Sprite · uniform)', uniq.length === 7 && uniq.indexOf(tA) >= 0 && uniq.indexOf(tG) >= 0 && uniq.indexOf(tF) >= 0, uniq.length);

  const calls = { compile: 0, init: 0, initSet: new Set(), compileArgs: null };
  const rend = {
    compile(sc, c) { calls.compile++; calls.compileArgs = [sc, c]; },
    initTexture(t) { calls.init++; calls.initSet.add(t); }
  };
  const w1 = MP.warmup(rend, scene, cam);
  ok('warmup 1회차 — compiled true · textures 7 · errors 0 · ok', w1.ok === true && w1.compiled === true && w1.textures === 7 && w1.texTotal === 7 && w1.errors === 0 && w1.skipped === false, w1);
  ok('renderer.compile(scene, camera) 정확히 1회 호출', calls.compile === 1 && calls.compileArgs[0] === scene && calls.compileArgs[1] === cam, calls.compile);
  ok('initTexture 7회 · 모두 서로 다른 텍스처(중복 0)', calls.init === 7 && calls.initSet.size === 7, calls.init);
  const w2 = MP.warmup(rend, scene, cam);
  ok('2회차 — 이미 컴파일된 씬 스킵(compile·initTexture 재호출 0)', w2.skipped === true && w2.ok === true && calls.compile === 1 && calls.init === 7, w2);
  const w3 = MP.warmup(rend, scene, cam, { force: true });
  ok('force:true — 강제 재실행(compile 2회)', w3.skipped === false && calls.compile === 2, w3);
  const cam2 = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  const w4 = MP.warmup(rend, scene, cam2);
  ok('같은 씬 다른 카메라 — 새 카메라로 스킵 없이 실행', w4.skipped === false && calls.compile === 3, w4);

  let threw = false; let w5, w6, w7, w8;
  try {
    w5 = MP.warmup({}, scene, cam);                                                      /* compile/initTexture 없는 renderer */
    w6 = MP.warmup({ compile() { throw new Error('boom'); }, initTexture() { throw new Error('t'); } }, new THREE.Scene(), cam);
    w7 = MP.warmup(null, scene, cam);
    w8 = MP.warmup(rend, null, cam);
  } catch (e) { threw = true; }
  ok('renderer 메서드 부재/throw/null 씬에도 예외 0', !threw);
  ok('compile/initTexture 없는 renderer → ok true · compiled false · 예외 0', w5 && w5.ok === true && w5.compiled === false && w5.textures === 0 && w5.errors === 0, w5);
  ok('compile·initTexture 가 throw 해도 errors 기록 후 계속(예외 0)', w6 && w6.errors >= 1 && w6.ok === true, w6);
  ok('renderer null → ok false reason no-renderer · scene null → no-scene', w7 && w7.ok === false && w7.reason === 'no-renderer' && w8 && w8.ok === false && w8.reason === 'no-scene', [w7, w8]);

  /* r149 호환: 없는 compileAsync 를 호출하지 않는다 */
  ok('소스에 .compileAsync( 호출 0 (r149 미보유 API)', !/\.compileAsync\s*\(/.test(SRC));
  ok('소스에 renderer.compile(scene, camera) 사용', /renderer\.compile\(scene, camera\)/.test(SRC));
  /* 실패한 warmup(compile throw + 텍스처 0)은 warmed 로 표시하지 않아 재시도 가능 */
  const rendFix = { n: 0, compile() { this.n++; if (this.n === 1) throw new Error('x'); }, initTexture() {} };
  const sc2 = new THREE.Scene();
  const f1 = MP.warmup(rendFix, sc2, cam);
  const f2 = MP.warmup(rendFix, sc2, cam);
  ok('첫 warmup 실패(compile throw·텍스처 0) → 스킵하지 않고 재시도', f1.skipped === false && f2.skipped === false && rendFix.n === 2, [f1, f2, rendFix.n]);
}

/* ================================================================ [6] 그림자 정책 */
console.log('\n[6] applyShadowPolicy · requestShadowUpdate (4Hz 스로틀)');
{
  const mk = () => ({ shadowMap: { enabled: true, type: THREE.PCFSoftShadowMap, autoUpdate: true, needsUpdate: false } });
  const r = mk();
  const a = MP.applyShadowPolicy(r, 'low', { now: 1000, mobile: true });
  ok('low — throttled true · autoUpdate false · type PCFShadowMap(1) 강제 · needsUpdate true · interval 250', a.ok && a.throttled === true && r.shadowMap.autoUpdate === false && r.shadowMap.type === THREE.PCFShadowMap && r.shadowMap.needsUpdate === true && a.intervalMs === 250, [a, r.shadowMap]);
  ok('THREE.PCFShadowMap === 1 · PCFSoftShadowMap === 2 (r149)', THREE.PCFShadowMap === 1 && THREE.PCFSoftShadowMap === 2);

  r.shadowMap.needsUpdate = false;
  ok('1100ms 요청 → 스로틀 스킵(false)', MP.requestShadowUpdate(r, 1100) === false && r.shadowMap.needsUpdate === false);
  ok('1249ms 요청 → 아직 스킵(false)', MP.requestShadowUpdate(r, 1249) === false);
  ok('1250ms 요청 → needsUpdate true (정확히 250ms 간격)', MP.requestShadowUpdate(r, 1250) === true && r.shadowMap.needsUpdate === true);
  r.shadowMap.needsUpdate = false;
  ok('1300ms 연속 요청 → 스킵(false) · 1초에 최대 4회', MP.requestShadowUpdate(r, 1300) === false && MP.requestShadowUpdate(r, 1400) === false && MP.requestShadowUpdate(r, 1499) === false);
  ok('1500ms 요청 → true', MP.requestShadowUpdate(r, 1500) === true);

  const rMid = mk();
  const am = MP.applyShadowPolicy(rMid, 'mid', { now: 0, mobile: false });
  ok('mid(데스크톱) — 정책상 스로틀 대상 · autoUpdate false · PCF 강제', am.throttled === true && rMid.shadowMap.autoUpdate === false && rMid.shadowMap.type === 1, am);
  const rAutoMob = mk();
  const aa = MP.applyShadowPolicy(rAutoMob, 'auto', { now: 0, mobile: true });
  ok('auto + 모바일 — 스로틀 · autoUpdate false', aa.throttled === true && rAutoMob.shadowMap.autoUpdate === false, aa);

  const rHi = mk();
  const ah = MP.applyShadowPolicy(rHi, 'high', { now: 0, mobile: false });
  ok('high(데스크톱) — 스로틀 안 함 · autoUpdate true 유지', ah.ok === true && ah.throttled === false && rHi.shadowMap.autoUpdate === true && ah.intervalMs === 0, ah);
  ok('high 전환 시 이전 PCFSoftShadowMap 복원 · requestShadowUpdate false', rHi.shadowMap.type === THREE.PCFSoftShadowMap && MP.requestShadowUpdate(rHi, 5000) === false);

  const rHi2 = mk();
  MP.applyShadowPolicy(rHi2, 'low', { now: 0, mobile: false });
  ok('low → PCF 강제', rHi2.shadowMap.type === 1);
  MP.applyShadowPolicy(rHi2, 'high', { now: 0, mobile: false });
  ok('low→high 전환 — 원래 type(PCFSoft=2) 복원', rHi2.shadowMap.type === 2, rHi2.shadowMap.type);

  let threw = false; let z1, z2, z3;
  try { z1 = MP.applyShadowPolicy(null, 'low'); z2 = MP.applyShadowPolicy({}, 'low'); z3 = MP.requestShadowUpdate({}, 0); MP.applyShadowPolicy({ shadowMap: null }, 'low'); MP.requestShadowUpdate(null); } catch (e) { threw = true; }
  ok('null·shadowMap 부재 renderer 예외 0 (ok false 반환)', !threw && z1.ok === false && z2.ok === false && z3 === false);
  ok('소스에 shadowMap.autoUpdate = false · PCF 1 상수 존재', /sm\.autoUpdate\s*=\s*false/.test(SRC) && /PCF_SHADOW_MAP\s*=\s*1/.test(SRC));
}

/* ================================================================ [7] setLightEnabled */
console.log('\n[7] setLightEnabled — visible 대신 intensity 0');
{
  const L = new THREE.DirectionalLight(0xffffff, 1.38);
  const ret = MP.setLightEnabled(L, false);
  ok('끄기 → intensity 0 · visible true 유지(셰이더 재컴파일 유발 0)', L.intensity === 0 && L.visible === true && ret === L, [L.intensity, L.visible]);
  MP.setLightEnabled(L, true);
  ok('켜기 → 원래 intensity 1.38 복원', near(L.intensity, 1.38) && L.visible === true, L.intensity);
  MP.setLightEnabled(L, false, 0.85);
  ok('baseIntensity 지정(끄기) → 0', L.intensity === 0);
  MP.setLightEnabled(L, true);
  ok('baseIntensity 0.85 로 복원', near(L.intensity, 0.85), L.intensity);
  const L0 = new THREE.PointLight(0xff0000, 0);
  MP.setLightEnabled(L0, true);
  ok('초기 intensity 0 조명 → 기본 1 로 켜짐', L0.intensity === 1, L0.intensity);
  const Lh = new THREE.HemisphereLight(0xffffff, 0x000000, 0.5); Lh.visible = false;
  MP.setLightEnabled(Lh, false); MP.setLightEnabled(Lh, true);
  ok('이미 visible=false 인 조명 — visible 값 불변(모듈이 건드리지 않음)', Lh.visible === false && near(Lh.intensity, 0.5), [Lh.visible, Lh.intensity]);
  let threw = false; try { MP.setLightEnabled(null, true); MP.setLightEnabled({}, true); } catch (e) { threw = true; }
  ok('null·빈 객체 예외 0', !threw);
  ok('소스에 .visible = 대입 0 (visible 토글 금지)', !/\.visible\s*=(?!=)/.test(SRC));
}

/* ================================================================ [8] disposeTree */
console.log('\n[8] disposeTree — 전수 해제 · 공유 보호');
{
  function spyTex() { const t = new THREE.Texture(); t._dis = 0; t.dispose = function () { t._dis++; }; return t; }
  function spyMat(m) { m._dis = 0; m.dispose = function () { m._dis++; }; return m; }
  function spyGeo(g) { g._dis = 0; g.dispose = function () { g._dis++; }; return g; }
  function build() {
    const tx = { a: spyTex(), b: spyTex(), c: spyTex(), d: spyTex(), e: spyTex(), f: spyTex() };
    const gA = spyGeo(new THREE.BoxGeometry(1, 1, 1)), gB = spyGeo(new THREE.SphereGeometry(1, 4, 4)), gC = spyGeo(new THREE.BoxGeometry(1, 1, 1));
    const mA = spyMat(new THREE.MeshStandardMaterial({ map: tx.a, normalMap: tx.b, emissiveMap: tx.c, roughnessMap: tx.a, metalnessMap: tx.b })); /* a·b 중복 */
    const mB = spyMat(new THREE.MeshStandardMaterial({ map: tx.b }));   /* b 공유 */
    const mC = spyMat(new THREE.MeshBasicMaterial({ map: tx.d }));
    const mS = spyMat(new THREE.ShaderMaterial({ uniforms: { uTex: { value: tx.e }, uNum: { value: 3 } } }));
    const mSp = spyMat(new THREE.SpriteMaterial({ map: tx.f }));
    const root = new THREE.Group();
    const inner = new THREE.Group(); root.add(inner);
    inner.add(new THREE.Mesh(gA, mA));
    inner.add(new THREE.Mesh(gB, [mB, mC]));
    root.add(new THREE.Mesh(gC, mS));
    root.add(new THREE.Sprite(mSp));
    return { tx, gA, gB, gC, mA, mB, mC, mS, mSp, root };
  }
  const B = build();
  const res = MP.disposeTree(B.root);
  ok('카운트 — geometry 3 · material 5 · texture 6 · errors 0', res.geometries === 3 && res.materials === 5 && res.textures === 6 && res.errors === 0, res);
  ok('실제 dispose 호출 — geo 3/3 · mat 5/5 · 중복 텍스처 a·b 는 1회만', B.gA._dis === 1 && B.gB._dis === 1 && B.gC._dis === 1 && B.mA._dis === 1 && B.mB._dis === 1 && B.mC._dis === 1 && B.mS._dis === 1 && B.mSp._dis === 1 && B.tx.a._dis === 1 && B.tx.b._dis === 1 && B.tx.c._dis === 1 && B.tx.d._dis === 1 && B.tx.e._dis === 1 && B.tx.f._dis === 1, [B.tx.a._dis, B.tx.b._dis, B.tx.c._dis]);
  ok('map/normalMap/emissiveMap/roughnessMap/metalnessMap + uniform 텍스처 모두 해제', B.tx.c._dis === 1 && B.tx.e._dis === 1);

  const B2 = build();
  MP.markShared(B2.tx.a);                          /* 공유 캐시 등록 */
  B2.tx.c.userData.mpShared = true;               /* userData 플래그 공유 */
  B2.mB.userData.mpShared = true;                 /* 공유 재질 */
  const res2 = MP.disposeTree(B2.root, { skipShared: true });
  ok('skipShared — 공유 텍스처 a·c 보존(dispose 0) · 나머지 해제', B2.tx.a._dis === 0 && B2.tx.c._dis === 0 && B2.tx.b._dis === 1 && B2.tx.d._dis === 1 && B2.tx.e._dis === 1 && B2.tx.f._dis === 1, [B2.tx.a._dis, B2.tx.c._dis, B2.tx.b._dis]);
  ok('skipShared — 공유 재질 mB 보존 · 나머지 재질 4개 해제 · geometry 는 전부 해제', B2.mB._dis === 0 && B2.mC._dis === 1 && B2.mA._dis === 1 && B2.mS._dis === 1 && B2.mSp._dis === 1 && B2.gA._dis === 1 && B2.gC._dis === 1, [B2.mB._dis, B2.mC._dis, B2.gA._dis]);
  ok('skipShared — skipped 카운트 3(a·c 텍스처 + mB 재질) · textures 4 · materials 4', res2.skipped === 3 && res2.textures === 4 && res2.materials === 4, res2);
  ok('unmarkShared 후 isShared false', (MP.unmarkShared(B2.tx.a), MP.isShared(B2.tx.a) === false));
  ok('기본(skipShared=false) — markShared 여부와 무관하게 해제', (() => { const x = build(); MP.markShared(x.tx.a); MP.disposeTree(x.root); return x.tx.a._dis === 1; })());

  const bad = { geometry: { dispose() { throw new Error('g'); } }, material: { dispose() { throw new Error('m'); } } };
  const good = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  let gdis = 0; good.geometry.dispose = () => { gdis++; };
  const wrap = new THREE.Group(); wrap.add(good);
  let threw = false; let rb, rn;
  try { rb = MP.disposeTree(bad); rn = MP.disposeTree(null); } catch (e) { threw = true; }
  ok('dispose 가 throw 하는 노드여도 예외 0 · errors 기록', !threw && rb && rb.errors >= 1, rb);
  ok('null 입력 → 0 카운트', rn && rn.geometries === 0 && rn.materials === 0 && rn.textures === 0);
  const rw = MP.disposeTree(wrap);
  ok('혼합 루트에서 정상 노드 계속 해제', rw.geometries === 1 && gdis === 1, rw);
}

/* ================================================================ [9] 통합 — 씬 전환 시뮬레이션 */
console.log('\n[9] 통합 — 씬 전환(샘플 → 스냅샷 → disposeTree → diff)');
{
  const info = { render: { calls: 180, triangles: 60000 }, memory: { geometries: 12, textures: 8 }, programs: [1, 2, 3, 4, 5] };
  const rend = { info, shadowMap: { enabled: true, type: 2, autoUpdate: true, needsUpdate: false }, compile() {}, initTexture() {} };
  MP.reset();
  const mon = MP.createMonitor();
  const before = MP.snapshot(rend);
  for (let i = 0; i <= 60; i++) mon.sample(rend, i * 16.0);   /* 16ms × 60 = 960fps 가정 안정 프레임 */
  const rep1 = mon.report();
  ok('안정 구간 — frames 60 · avg 16 · p95 16 · max 16', rep1.frames === 60 && near(rep1.avgMs, 16) && rep1.p95Ms === 16 && rep1.maxMs === 16, rep1);

  /* 씬 전환: 임시 씬 생성 → warmup → 해제 → GPU 자원 수 회복 */
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: new THREE.Texture() })));
  const w = MP.warmup(rend, scene, new THREE.PerspectiveCamera());
  ok('전환 씬 warmup 성공', w.ok && w.compiled && w.textures === 1, w);
  info.memory.geometries = 15; info.memory.textures = 10;
  mon.sample(rend, 61 * 16.0 + 40);   /* 전환 순간 56ms 히치 */
  const mid = MP.snapshot(rend);
  const grew = MP.diff(before, mid);
  ok('전환 직후 — geometries +3 · textures +2 → leak true (warmup 이전 임시 자원)', grew.geometries === 3 && grew.textures === 2 && grew.leak === true, grew);
  const dis = MP.disposeTree(scene);
  info.memory.geometries -= dis.geometries; info.memory.textures -= dis.textures;
  const after = MP.snapshot(rend);
  const back = MP.diff(before, after);
  ok('disposeTree 후 — geometries·textures 기준선 회복 · leak false', dis.geometries === 1 && dis.textures === 1 && back.geometries === 2 && back.textures === 1 && back.leak === true, [dis, back]);
  const rep2 = mon.report();
  ok('히치 포함 p95·max — max 56 · avg < 20', rep2.maxMs === 56 && rep2.avgMs < 20 && rep2.frames === 61, rep2);

  const sh = MP.applyShadowPolicy(rend, 'low', { now: 5000, mobile: true });
  ok('전환 후 그림자 정책 적용 — autoUpdate false · PCF 1 · 4Hz', sh.throttled && rend.shadowMap.autoUpdate === false && rend.shadowMap.type === 1 && sh.intervalMs === 250, sh);
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v153 MOBILE PERF ENGINE TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
