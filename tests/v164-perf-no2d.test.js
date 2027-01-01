/* ⚡ v164 병렬 4 — 몬스터 웨이브! 대량 스폰 최적화 + 3D 게임 잔여 2D 이펙트 소탕
   실행: node tests/v164-perf-no2d.test.js   (Node + jsdom + lib/three.min.js + @napi-rs/canvas · Chromium 0 · 결정적)
   검증:
     [1] 구문 · SAVE_KEY/SAVE_VERSION 불변 · index.html 무접촉 · 소스 가드(2D 스프라이트 0 · 풀링/쓰로틀/할당 가드)
     [2] 전투 HUD backdrop-filter 제거 CSS (style-v148-sv-horde.css v164 블록 · 기존 v148 보존)
     [3] 실제 updateSurvival 런타임 — 몬스터 웨이브! 씬 THREE.Sprite 0 · InstancedMesh 반딧불/등불 · LowPolyVFX 3D 파편 경로
     [4] Sakuga 2D 플립북 0 · 프레임 예산 · 킬 SFX/진동 스로틀 · 치명타 데미지 숫자 DOM 예산 · 소품 컬링 · 몹 그림자 컬링
     [5] 기존 회귀 테스트 PASS (v153-mobile-perf · v153-perf-fixes · v153-vs-classic · v152-lowpoly-vfx · v160-sv-fix · v161-layer-lock · v148-sv-horde-60fps) */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const sleepMs = (ms) => { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch (e) {} };

const ARC = read('js/petland-arcade.js');
const CSS_PATH = 'style-v148-sv-horde.css';
const CSS = read(CSS_PATH);
const SV_START = ARC.indexOf('function svBuildThemeDecor(sc){');
const SV_END = ARC.indexOf('function updateSurvivalCamera(dt){');
const SV_SRC = ARC.slice(SV_START, SV_END);

/* ================================================================ [1] 정적 가드 */
section('[1] 구문 · 불변 · 소스 가드');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-arcade.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg = String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check js/petland-arcade.js', syn, msg);
  const CORE = read('js/petland-v96-core.js'), DATA = read('js/petland-data.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save / 37 · v24 / 24)',
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) &&
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(DATA) && /D\.SAVE_VERSION\s*=\s*24\s*;/.test(DATA));
  ok('수정 arcade.js 에 SAVE_KEY/SAVE_VERSION 대입 0', !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(ARC));
  ok('index.html = v165 통합 릴리스(캐시버스터 ?v=165 승격) 해시 동일', sha('index.html') === '014ebd112a15b5ed0f1d0d2d947a22ad32757e1651ffaca42baff8dc85cbe7d1', sha('index.html'));

  ok('몬스터 웨이브! 전 구간(svBuildThemeDecor ~ updateSurvivalCamera) THREE.Sprite / SpriteMaterial 생성 0',
    SV_SRC.indexOf('new THREE.Sprite') < 0 && SV_SRC.indexOf('SpriteMaterial') < 0);
  ok('S.fx = svMakeFx3D(S, W.createFX(sc)) — createFX Sprite 풀 폐지 퍼사드', ARC.indexOf('S.fx = svMakeFx3D(S, W.createFX(sc));') >= 0 && ARC.indexOf('S.fx = W.createFX(sc);') < 0);
  ok('S.fx.ring 3D 위임 계약 유지', /S\.fx\.ring = function \(x, z, o\) \{ return svShock144\(S, x, z, o\); \}/.test(ARC));
  ok('svMakeFx3D burst·lure → svLp3D · update 위임 · 프레임 예산 상수(고 5 / 저 3)',
    /const SV_FX3D_BUDGET_HIGH = 5, SV_FX3D_BUDGET_LOW = 3;/.test(ARC) && /function svMakeFx3D\(S, base\)/.test(ARC) &&
    /return svLp3D\(S, x, y, z, col, k, !!o\.force\);/.test(ARC) && /update\(dt\)\{ if \(base && base\.update\) return base\.update\(dt\); \}/.test(ARC));
  ok('등불 24 · 반딧불 56 → InstancedMesh(3D 발광 오브) 1콜씩', /lanternGlowInst = new THREE\.InstancedMesh\(new THREE\.OctahedronGeometry\(0\.5, 0\), _glowMatL, 24\)/.test(ARC) && /fireflyInst = new THREE\.InstancedMesh\(new THREE\.OctahedronGeometry\(0\.5, 0\)/.test(ARC) && /_ffCap = 56;/.test(ARC));
  ok('등불 바닥 원형(pool) · 룬 · 달빛 · 상자/화염구/도끼 · 바이옴 글로우 Sprite 폐지', /const glowSprite = \(grp, gx, gy, gz, color, scale, op\) => null;/.test(ARC) && ARC.indexOf('S.themeMoonGlow = null;') >= 0 && ARC.indexOf('const flameMat = new THREE.SpriteMaterial') < 0 && ARC.indexOf('bglow') < 0 && ARC.indexOf('chGlow') < 0);
  ok('적 풀 glowSp Sprite 폐지 · 보스만 그림자 캐스터(shadow: role === \'boss\') + traverse 후 override',
    /shadow: role === 'boss'/.test(ARC) && /let glowSp = null; \/\* v164: 2D Sprite 글로우 폐지 \*\//.test(ARC) &&
    /const _cast = p\.role === 'boss'; if \(p\.model && p\.model\.traverse\) p\.model\.traverse\(o => \{ if \(o\.isMesh \|\| o\.isSkinnedMesh\) \{ o\.castShadow = _cast; o\.receiveShadow = false; \} \}\);/.test(ARC));
  ok('Sakuga 2D 재생 제거 — svSak 가 D.Sakuga.play 를 호출하지 않고 svSak3D 로 라우팅', (() => { const seg = ARC.slice(ARC.indexOf('W.svSak = function'), ARC.indexOf('function svChapterFor')).replace(/\/\*[\s\S]*?\*\//g, ''); return seg.indexOf('D.Sakuga.play(') < 0 && /function svSak3D\(scene, effect, o, rec\)/.test(ARC) && /return svSak3D\(scene, effect, o \|\| \{\}, rec\);/.test(seg) && /LP\.slashRibbon\(/.test(ARC); })());
  ok('svPoolTake 무할당 — S.pool.filter/find/sort 제거', (() => { const seg = ARC.slice(ARC.indexOf('function svPoolTake(role){'), ARC.indexOf('function svPickRole(){')); return seg.indexOf('S.pool.filter(') < 0 && seg.indexOf('cands') < 0 && seg.indexOf('act.sort(') < 0 && seg.indexOf('.filter(') < 0 && /for \(let i = 0; i < pool\.length; i\+\+\) \{ const q = pool\[i\]; if \(q\.role === role && !q\.active && !q\.dying\)/.test(seg); })());
  ok('svPickRole 무할당 — 배열 push/reduce 제거', (() => { const seg = ARC.slice(ARC.indexOf('function svPickRole(){'), ARC.indexOf('function svAliveEnemies(){')); return seg.indexOf('reduce(') < 0 && seg.indexOf('pool.push') < 0 && seg.indexOf('const pool = []') < 0 && seg.indexOf('wBomber') >= 0; })());
  ok('킬 SFX 70ms · navigator.vibrate 140ms 스로틀 (콤보 카운트는 매 킬)', /S\.killCombo = \(S\.killCombo \|\| 0\) \+ 1;/.test(ARC) && /_nowP - S\._killSfxT >= 70/.test(ARC) && /_nowP - S\._vibAt >= 140/.test(ARC));
  ok('데미지 숫자 DOM 프레임 예산 3 + 90ms 스로틀', /const _domOk = \(S\._dmgDomN \|\| 0\) < 3;/.test(ARC) && /if \(\(crit && _domOk\) \|\| _nowP - \(S\._dmgNumT \|\| 0\) >= 90\)/.test(ARC));
  ok('프레임 예산 리셋(_lpFrameN·_dmgDomN) · 소품 28m 컬링(visible 토글 + 스킵)', /S\._lpFrameN = 0; S\._dmgDomN = 0;/.test(ARC) && /const near = d2 < 784; if \(b\.grp\.visible !== near\) b\.grp\.visible = near; if \(!near\) continue;/.test(ARC));
  ok('혼잡(40마리 초과) 스킨 애니메이션 20Hz 상한', /const _mi = \(S\._aliveCount \|\| 0\) > 40 \? 0\.05 :/.test(ARC));
  ok('updateSurvival 안 new THREE / filter / map / slice / sort 0', (() => { const s = ARC.indexOf('function updateSurvival(dt, input){'), e = ARC.indexOf('function svUpdateModels(dt){'); const body = ARC.slice(s, e); return !/new THREE\./.test(body) && !/\.filter\(/.test(body) && !/\.map\(/.test(body) && !/\.slice\(\)/.test(body) && !/\.sort\(/.test(body); })());
  ok('svUpdateHoly — holyInfo 재사용 객체 · filter 배열 생성 0', ARC.indexOf('trailVis: (S.holyTrails || []).filter') < 0 && /const _hi = S\.holyInfo \|\| \(S\.holyInfo = \{\}\); let _tv = 0;/.test(ARC));
  ok('svShock144 — 3D 파편 중복 호출 제거(V.shockwave 분기 안 arcadeLpBurst 0) · 저사양 식 유지', (() => { const seg = ARC.slice(ARC.indexOf('function svShock144('), ARC.indexOf('const SV_FX3D_BUDGET_HIGH')); const br = seg.slice(seg.indexOf('if (V && V.shockwave'), seg.indexOf('return rec;')); return br.indexOf('arcadeLpBurst') < 0 && /S\.fx\.burst\(x, 0\.9, z, \{ color: col, count: Math\.max\(3, Math\.round\(\(3 \+ r1 \* 2\.0\) \* \(_low \? 0\.5 : 1\)\)\), speed: Math\.max\(1\.6, r1 \* 1\.1\)/.test(br); })());
}

/* ================================================================ [2] CSS */
section('[2] 전투 HUD backdrop-filter 제거 CSS');
{
  const i = CSS.indexOf('v164 — 3D 게임 전투 중 상시 노출');
  const blk = i >= 0 ? CSS.slice(i) : '';
  ok('style-v148-sv-horde.css — v164 블록 존재', i > 0 && blk.length > 100);
  const sels = ['#v59Hud .v59-chip', '#svBoss', '#rushBoss', ':is(#arcadeQuitBtn, #svExit', '.v9-joybase', '#comboHud', '#dungeonUI .dg-top', '#dungeonUI .dg-vitals', '#dungeonUI .dg-boss', '#fieldRaidBanner'];
  ok('전투 상시 HUD 셀렉터 10종 포함', sels.every(s => blk.indexOf(s) >= 0), sels.filter(s => blk.indexOf(s) < 0));
  ok('v164 블록 안 backdrop-filter: blur 0 · none !important 적용', blk.indexOf('blur(') < 0 && (blk.match(/backdrop-filter: none !important;/g) || []).length >= 2);
  ok('기존 v148 규칙 보존 (1행 그리드 · survival-hp · 몹 HP 바 슬림)', (() => { const flat = CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' '); return /#v59Hud#v59Hud\[data-game="survival"\]\.on \{ display: grid !important; grid-template-columns: auto minmax\(0, 1fr\) auto !important;/.test(flat) && /\.v96-hpbars\.survival-hp \{ z-index: 87 !important; \}/.test(flat) && /\.v96-hpbars\.survival-hp \.v96-hpbar\.mob \.hb-track \{ width: 26px !important; height: 5px !important;/.test(flat); })());
}

/* ================================================================ 공용 jsdom 런타임 */
function makeEnv() {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
    '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
    '<div id="arcadeHubModal"></div><div id="arcadeBody"></div><div id="arcadePause"></div><div id="survivalHud"><div id="svBoss"></div></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(read('lib/three.min.js'));
  const THREE = win.THREE;
  win.eval(read('js/petland-data.js'));
  const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} }; const W = D.W;
  W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: true }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = () => {
    const g = new THREE.Group();
    for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff })); m.position.x = k * 0.3; g.add(m); }
    return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: g.children.map(m => m.material), acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } };
  };
  W.makeClassHero = () => ({ group: new THREE.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
  W.makePet = () => ({ group: new THREE.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  const baseFx = { burst: 0, lure: 0 };
  W.createFX = () => ({
    burst() { baseFx.burst++; }, lure() { baseFx.lure++; }, ring() {}, update() {}
  });
  W.vfxTex = () => null; W.portrait = () => '';
  const sak = { plays: 0 };
  D.Sakuga = { play() { sak.plays++; return { played: 1 }; }, stopAll() {}, hit() { sak.plays++; }, remove() {}, effect: [], palForHex() { return 'impact_amber'; }, palForClass() { return 'azure_steel'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {}, sfx() {}, haptic() {}, end() { return {}; }, api: {} };
  D.FX = { boom() {} };
  const domFloat = { n: 0 }; D.UI.floatTextWorld = () => { domFloat.n++; };
  const vib = { n: 0 }; win.navigator.vibrate = function () { vib.n++; return true; };
  const sfx = { clash: 0, boom: 0, gemChime: 0, moleBonk: 0 };
  win.GameAudio = { clash() { sfx.clash++; }, boom() { sfx.boom++; }, gemChime() { sfx.gemChime++; }, moleBonk() { sfx.moleBonk++; }, jingleLevel() {}, levelup() {}, roar() {}, bell() {}, jingleJackpot() {}, casinoSpin() {} };
  try { win.eval(read('js/petland-v152-lowpoly-vfx.js')); } catch (e) { console.log('LP load err', e.message); }
  const lpCalls = { sparks: 0, sparksMade: 0, smoke: 0, ribbons: 0 };
  if (win.LowPolyVFX) {
    const origSparks = win.LowPolyVFX.sparks.bind(win.LowPolyVFX);
    win.LowPolyVFX.sparks = function (pos, opts) { const n = origSparks(pos, opts); lpCalls.sparks++; lpCalls.sparksMade += n; return n; };
    const origSmoke = win.LowPolyVFX.smoke.bind(win.LowPolyVFX);
    win.LowPolyVFX.smoke = function (pos, opts) { lpCalls.smoke++; return origSmoke(pos, opts); };
    const origRib = win.LowPolyVFX.slashRibbon.bind(win.LowPolyVFX);
    win.LowPolyVFX.slashRibbon = function (pos, dir, opts) { const r = origRib(pos, dir, opts); if (r) lpCalls.ribbons++; return r; };
  }
  win.eval(read('js/petland-arcade.js'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(read('js/petland-arcade-ui.js'));
  win.eval(read('js/petland-v96-boss.js'));
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' });
  W.arcadeDebug.svGod(true);
  try { W.arcade.sv.cfg.hpMul = 60; } catch (e) {}
  const S = W.arcade.sv;
  const countSprites = () => { let n = 0; S.scene.traverse(o => { if (o.isSprite) n++; }); return n; };
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, S, baseFx, sak, domFloat, vib, sfx, lpCalls, countSprites };
}

/* ================================================================ [3] 런타임 — 몬스터 웨이브! 씬 2D 스프라이트 0 */
section('[3] 런타임 — 몬스터 웨이브! 씬 THREE.Sprite 0 · InstancedMesh 3D 장식 · LowPolyVFX 라우팅');
const env = makeEnv();
const { win, W, D, DBG, S, THREE, baseFx, sak, domFloat, vib, sfx, lpCalls, countSprites } = env;
{
  ok('LowPolyVFX 로드 · survival 씬 생성', !!win.LowPolyVFX && !!S.scene && S.enemyCap === 58 && S.gemCap === 180);
  ok('생성 직후 씬 THREE.Sprite 0장 (기존: 등불 24 + 반딧불 56 + 룬 6 + 달 1 + 상자·화염구·도끼 글로우 + 적 glow)', countSprites() === 0, countSprites());
  ok('등불 글로우 InstancedMesh(24) · 바닥 원형 pool 0', !!S.themeLantern.glowInst && S.themeLantern.glowInst.isInstancedMesh === true && S.themeLantern.glowInst.count === 24 && S.themeLantern.glows.length === 0 && S.themeLantern.pools.length === 0);
  ok('반딧불 InstancedMesh(56 · frustumCulled false) · 구 스프라이트 배열 0', S.fireflyInst && S.fireflyInst.isInstancedMesh === true && S.fireflyInst.count === 56 && S.fireflyInst.frustumCulled === false && S.fireflies.length === 0 && S.fireflyData.length === 56);
  ok('S.fx 퍼사드 — burst·lure·ring·update 4종', typeof S.fx.burst === 'function' && typeof S.fx.lure === 'function' && typeof S.fx.ring === 'function' && typeof S.fx.update === 'function');
  ok('부서지는 소품 228개 — 지오메트리 공유(촛대·상자 4종 지오메트리 재사용)', S.breakables.length === 228 && (() => { const set = new Set(); let meshes = 0; S.breakGroup.traverse(o => { if (o.isMesh) { set.add(o.geometry); meshes++; } }); return meshes === 456 && set.size <= 4; })());
  ok('적 풀 그림자 — 비-보스 54마리 모델 castShadow false · 보스 2마리 true', (() => {
    let nonBossCast = 0, bossCast = 0, nonBossMeshes = 0, bossMeshes = 0;
    for (const p of S.pool) { p.model.traverse(o => { if (o.isMesh) { if (p.role === 'boss') { bossMeshes++; if (o.castShadow) bossCast++; } else { nonBossMeshes++; if (o.castShadow) nonBossCast++; } } }); }
    return nonBossMeshes > 100 && bossMeshes > 0 && nonBossCast === 0 && bossCast === bossMeshes;
  })());
  /* 프레임 예산 — S.fx.burst 20회(각 count 10 → k 6) → 고사양 5회만 생성 */
  S._lpFrameN = 0; lpCalls.sparks = 0; lpCalls.sparksMade = 0;
  for (let i = 0; i < 20; i++) S.fx.burst(0, 1, 0, { color: 0xffe066, count: 10 });
  ok('S.fx.burst 20회 → 프레임 예산 5회(스파크 30개)만 · base createFX 버스트 0', lpCalls.sparks === 5 && lpCalls.sparksMade === 30 && baseFx.burst === 0 && baseFx.lure === 0, { calls: lpCalls.sparks, made: lpCalls.sparksMade, base: baseFx.burst });
  ok('force:true 는 예산 우회', (() => { const before = lpCalls.sparks; S.fx.burst(0, 1, 0, { color: 0xffe066, count: 10, force: true }); return lpCalls.sparks === before + 1; })());
  S._lpFrameN = 0; lpCalls.lure = 0;
  S.fx.lure(0, 0.5, 0, 0.2, 0.7, 0.2, { color: 0x7fd8ff });
  ok('S.fx.lure → 3D 스파크(스프라이트 0) · base.lure 0', baseFx.lure === 0 && countSprites() === 0);
}

/* ================================================================ [4] 대량 교전 — Sakuga 0 · 스로틀 · 컬링 */
section('[4] 대량 교전(몹 56 + 웨폰 6종) — 2D 0 · Sakuga 0 · 스로틀 · 컬링');
{
  S.t = 120; S.bossHold = 0;
  ['slash', 'aura', 'holy', 'bolt', 'whip', 'lightning'].forEach(id => { try { DBG.svGrantWeapon(id); } catch (e) {} });
  let spawned = 0;
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; const e = DBG.svSpawnAt('minion', Math.cos(a) * (1.6 + (i % 5) * 0.5), Math.sin(a) * (1.6 + (i % 5) * 0.5)); if (e) spawned++; }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (DBG.svSpawnAt('warrior', Math.cos(a) * 2.6, Math.sin(a) * 2.6)) spawned++; }
  ok('몹 대량 스폰 — 56마리 풀 포화', spawned >= 48, spawned);
  sak.plays = 0; lpCalls.sparks = 0; lpCalls.ribbons = 0;
  for (let i = 0; i < 60; i++) {
    if (S.paused === 'draft') W.arcadeDraftPick(0);
    else if (S.paused === 'chest') { W.arcadeChestSpin(); W.arcadeChestClose(); }
    else if (!S.paused && !S.over) DBG.svStep(1, 1 / 60, 0, 0);
  }
  ok('60프레임 대량 교전 — D.Sakuga.play(2D 플립북) 0회', sak.plays === 0, sak.plays);
  ok('3D LowPolyVFX 파편·리본·연기 생성 > 0 (2D→3D 대체 동작)', lpCalls.sparks > 0 && (lpCalls.sparksMade > 0) && (lpCalls.ribbons > 0 || lpCalls.smoke > 0), { sparks: lpCalls.sparks, made: lpCalls.sparksMade, ribbons: lpCalls.ribbons, smoke: lpCalls.smoke });
  ok('전투 60프레임 후에도 씬 THREE.Sprite 0장 · base createFX 호출 0', countSprites() === 0 && baseFx.burst === 0 && baseFx.lure === 0, { sprites: countSprites(), base: baseFx });
  ok('W.svSak 계약 — 고사양 slash → {played:1} 3D 리본 · impact_splash → {played:1} (2D 0)', (() => { const a = W.svSak(S.scene, 'slash_horizontal', { x: 0, y: 1, z: 0, dir: 0, size: 2, pal: 'impact_amber' }); const b = W.svSak(S.scene, 'impact_splash', { x: 0, y: 1, z: 0 }); return a && a.played === 1 && b && b.played === 1 && sak.plays === 0; })());
  ok('W.svSak 저사양 게이트 유지 — impact_splash → null', (() => { W.quality = 'low'; const r = W.svSak(S.scene, 'impact_splash', { x: 0, y: 1, z: 0 }); W.quality = 'high'; return r === null; })());
  /* 소품 컬링 */
  const br = S.breakables;
  const visN = br.filter(b => b.alive && b.grp.visible).length;
  ok('부서지는 소품 228개 중 28m 안만 표시(보이는 그룹 ≤ 13)', visN <= 13 && br.length === 228, visN);
  /* 킬 SFX/진동 스로틀 — 같은 순간 다수 처치 */
  for (let i = 0; i < 20; i++) DBG.svSpawnAt('minion', 1.0 + (i % 5) * 0.2, 1.0);
  vib.n = 0; sfx.clash = 0; sfx.gemChime = 0; sfx.moleBonk = 0;
  const killed = DBG.svKills();
  const vib1 = vib.n;
  ok('한 프레임 다수 처치(' + killed + '마리) → navigator.vibrate ≤ 2회 · 처치 SFX 세트 ≤ 2회(기존: 킬마다 호출)', killed >= 15 && vib1 >= 1 && vib1 <= 2 && sfx.clash <= 2 && sfx.gemChime <= 2 && sfx.moleBonk <= 2, { killed, vib: vib1, sfx });
  ok('킬 콤보 카운트는 매 킬 누적', (S.killCombo || 0) >= killed, S.killCombo);
  sleepMs(160);
  for (let i = 0; i < 45; i++) { if (S.paused === 'draft') W.arcadeDraftPick(0); else if (!S.paused && !S.over) DBG.svStep(1, 1 / 60, 0, 0); } /* 사망 모션(0.55s) 종료 → 풀 반환 */
  let placed2 = 0;
  for (let i = 0; i < 6; i++) { if (DBG.svSpawnAt('minion', 1.2 + i * 0.2, 1.0)) placed2++; }
  DBG.svKills();
  ok('160ms 뒤 다시 처치 → 진동 스로틀 해제되어 +1회 호출 (재스폰 ' + placed2 + ')', placed2 >= 1 && vib.n === vib1 + 1, [vib1, vib.n]);
  /* 치명타 데미지 숫자 DOM 프레임 예산 */
  for (let i = 0; i < 45; i++) { if (S.paused === 'draft') W.arcadeDraftPick(0); else if (!S.paused && !S.over) DBG.svStep(1, 1 / 60, 0, 0); }
  let placed = 0;
  for (let i = 0; i < 16; i++) { const rr = DBG.svSpawnAt('warrior', Math.sin((i - 7.5) * 0.05) * 1.4, 1.5 + (i % 3) * 0.3); if (rr) placed++; }
  const sw = S.weapons.find(w => w.id === 'slash'); if (sw) sw.cdT = 0;
  S.player.face = 0; domFloat.n = 0; const origRnd = win.Math.random; win.Math.random = () => 0.005; /* 치명타 확정 */
  try { DBG.svStep(1, 1 / 60, 0, 0); } catch (e) {}
  win.Math.random = origRnd;
  ok('치명타 확정 + 광역 타격 1프레임(' + placed + '마리 배치) → floatTextWorld DOM 호출 ≤ 3 (프레임 예산)', placed >= 10 && domFloat.n >= 1 && domFloat.n <= 3, { placed, dom: domFloat.n });
  ok('최종 씬 스프라이트 0 · 스킨 애니메이션 혼잡 상한 상수 유지', countSprites() === 0 && S.enemyCap === 58 && S.gemCap === 180);
}

/* ================================================================ [5] 기존 회귀 테스트 */
section('[5] 기존 회귀 테스트 PASS');
{
  const children = ['v153-mobile-perf', 'v153-perf-fixes', 'v153-vs-classic', 'v152-lowpoly-vfx', 'v160-sv-fix', 'v161-layer-lock', 'v148-sv-horde-60fps', 'v127-rush-sv-polish'];
  const bad = [];
  for (const n of children) {
    const r = require('child_process').spawnSync(process.execPath, [P('tests/' + n + '.test.js')], { encoding: 'utf8', timeout: 180000 });
    const out = (r.stdout || '') + (r.stderr || '');
    if (r.status !== 0 || /FAIL\s+[1-9]/.test(out)) bad.push(n + '(exit=' + r.status + ')');
  }
  ok('기존 테스트 8종 PASS (mobile-perf · perf-fixes · vs-classic · lowpoly-vfx · sv-fix · layer-lock · sv-horde · v127 rush/sv)', bad.length === 0, bad);
}

console.log('\n============================================================');
console.log('  v164 PERF NO2D TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('  FAILS:'); FAILS.forEach(f => console.log('   - ' + f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
