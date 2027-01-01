/* ⚡ v165 병렬 1 — 던전(petland-dungeon.js) · 필드(petland-world.js) 잔여 2D Sprite/Sakuga 소탕 + 3D 대체
   실행: node tests/v165-no2d-dungeon-world.test.js   (Node · lib/three.min.js r149 실제 로드 · vm/jsdom 0)
   검증:
     [0] 문법·불변 — node --check(world·dungeon·테스트) · SAVE_KEY/SAVE_VERSION 불변 · petland-arcade.js 무접촉(해시)
     [1] 정적 — petland-dungeon.js: new THREE.Sprite 0 · SpriteMaterial 0 · D.Sakuga.play 는 LowPolyVFX 미탑재 폴백 3곳뿐
         · G.fx = dgMakeFx3D · 횃불·화로 InstancedMesh · 프레임 예산 상수(고 5/저 3) · 킬 SFX/진동 스로틀
     [2] 정적 — petland-world.js: new THREE.Sprite 는 호환 팩토리 W.createFX 내부 2곳뿐(런타임 미사용)
         · W.makeFx3D 퍼사드 · fx3dGlow/Flame/Spark 3D 메시 · Fd/Cf/Ar.fx = makeFx3D · 프레임 예산 · 스로틀
     [3] 런타임(세계) — 실제 THREE + LowPolyVFX: fx3dGlow/Flame/Spark = Mesh(공유 지오·재질) · makeFx3D 20연타 → 고 5/저 3회
         · update 리셋 · force 우회 · ring 큰 충격=V143VFX.impact(crack) / 중형=V144VFX.shockwave · 스로틀
     [4] 런타임(던전) — 실제 LowPolyVFX + 던전 모듈: 퍼사드 예산 · slashRibbon · ko_finisher 3D + LowPolyVFX 미탑재 시 D.Sakuga 폴백
         · 보스 격파 시 씬 Sprite 0 · flashFx = 3D Mesh · 몹 피해 SFX 70ms 스로틀
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail){
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t){ console.log('\n' + t); }

const WORLD = read('js/petland-world.js');
const DUN = read('js/petland-dungeon.js');
const LOWPOLY = read('js/petland-v152-lowpoly-vfx.js');
const THREE = require(P('lib/three.min.js'));
const stripC = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/* ================================================================ [0] 문법·불변 */
section('[0] 문법·불변 — node --check · SAVE 불변 · petland-arcade.js 무접촉');
{
  let syn = true, err = '';
  for (const f of ['js/petland-world.js', 'js/petland-dungeon.js', 'tests/v165-no2d-dungeon-world.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — petland-world.js · petland-dungeon.js · 테스트 통과', syn, err || undefined);
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE));
  ok('world · dungeon 에 SAVE_KEY/SAVE_VERSION 대입 0', !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(WORLD) && !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(DUN));
  ok('petland-arcade.js = v165 병렬2 머지 결과 해시 그대로 (병렬1 수정 0 · 병렬2 러시 3D 소탕분 포함)',
    sha('js/petland-arcade.js') === '27a3f7f927abc9ca8225e6e39ac6ac96fdebbaf132a4f064d292466fe9dd29f2');
  ok('index.html 무접촉 — ?v=167 유지', read('index.html').includes('js/petland-v101.js?v=167') && read('index.html').includes('js/petland-v152-lowpoly-vfx.js?v=167'));
}

/* ================================================================ [1] 정적 — dungeon */
section('[1] 정적 — petland-dungeon.js: 2D Sprite 0 · Sakuga 는 3D 우선 + 미탑재 폴백 3곳뿐');
{
  ok('new THREE.Sprite( 0 · SpriteMaterial 0', (DUN.match(/new THREE\.Sprite\(/g) || []).length === 0 && DUN.indexOf('SpriteMaterial') < 0, (DUN.match(/new THREE\.Sprite\(/g) || []).length);
  const sakPlay = DUN.match(/D\.Sakuga\.play\(/g) || [];
  ok('D.Sakuga.play 는 3곳뿐 — dgSak 폴백 1 + v151 계약 리터럴(분노 g.scene · 보스 강타 G2.scene) 폴백 2 (전부 LP 미탑재 분기)',
    sakPlay.length === 3 && DUN.indexOf('D.Sakuga.play(g.scene, \'ground_slam\'') >= 0 && DUN.indexOf('D.Sakuga.play(G2.scene, \'ground_slam\'') >= 0
    && /function dgSak\(scene, effect, o\)\{\s*if \(dgSak3D\(scene, effect, o\)\) return \{ played: 1, v165: '3d' \};/.test(DUN)
    && /if \(!dgSak3D\(g\.scene, 'ground_slam'/.test(DUN) && /if \(!dgSak3D\(G2\.scene, 'ground_slam'/.test(DUN), sakPlay.length);
  ok('3D 우선 Sakuga — DG_SLASH_KINDS(6종) → slashRibbon · hit/crit/impact → dgLpBurst3D · ground_slam/ko_finisher → V144VFX.shockwave · charge_aura → 파편',
    DUN.indexOf('function dgSak3D(scene, effect, o)') >= 0 && /slash_horizontal: 1, slash_cross: 1, slash_rising: 1, slash_overhead: 1, slash_spin: 1, thrust_pierce: 1/.test(DUN)
    && DUN.indexOf("DG_SLASH_KINDS[effect]") >= 0 && DUN.indexOf('LP.slashRibbon(') >= 0
    && DUN.indexOf("effect === 'hit_spark_light'") >= 0 && DUN.indexOf("effect === 'ground_slam' || effect === 'ko_finisher'") >= 0 && DUN.indexOf('V.shockwave(scene, x, z') >= 0);
  ok('D.Sakuga.hit 0 — dgSakHit 경유(3D 파편 → 미탑재 시 폴백)', (DUN.match(/D\.Sakuga\.hit\(/g) || []).length === 1 && DUN.indexOf('function dgSakHit(scene, x, y, z, o)') >= 0);
  ok('프레임 예산 상수 — DG_FX3D_BUDGET_HIGH = 5 · DG_FX3D_BUDGET_LOW = 3 · 저사양 50% 캡 · updateDungeon 리셋',
    /const DG_FX3D_BUDGET_HIGH = 5, DG_FX3D_BUDGET_LOW = 3;/.test(DUN) && DUN.indexOf('if (dgLowFx()) n = Math.max(1, Math.round(n * 0.5));') >= 0
    && DUN.indexOf('G2._lpFrameN = 0; G2._shockFrameN = 0;') >= 0);
  ok('G.fx = dgMakeFx3D(W.createFX(sc)) — Sprite 풀 대신 3D 퍼사드 · burst/ring/lure/update 구현',
    DUN.indexOf('G.fx = dgMakeFx3D(W.createFX(sc));') >= 0 && DUN.indexOf('function dgMakeFx3D(base)') >= 0 && DUN.indexOf('isFx3D: true') >= 0 && DUN.indexOf('lure(x, y, z, tx, ty, tz, o)') >= 0);
  ok('횃불·화로 = InstancedMesh 4개(불꽃·글로우 각 1콜) — torchFlameIM · torchGlowIM · brazierFlameIM · brazierGlowIM',
    DUN.indexOf('const torchFlameIM = new THREE.InstancedMesh(dgFlameGeo, dgFlameMat, torchList.length)') >= 0 && DUN.indexOf('const torchGlowIM = new THREE.InstancedMesh(dgOrbGeo, dgGlowMat, torchList.length)') >= 0
    && DUN.indexOf('G.torchFlameIM = torchFlameIM; G.torchGlowIM = torchGlowIM;') >= 0 && DUN.indexOf('G.brazierFlameIM = bFl; G.brazierGlowIM = bGl;') >= 0);
  ok('보스 글로우 · 샘 글로우 · 포탈 결정 조각·텍스트 배지 · Kenney 플래시 전부 3D 메시',
    DUN.indexOf('new THREE.Mesh(_bglOrb, new THREE.MeshBasicMaterial({ color: 0xff5a3a') >= 0 && DUN.indexOf('new THREE.Mesh(dgOrbGeo, new THREE.MeshBasicMaterial({ color: 0x5fd0ff') >= 0
    && DUN.indexOf('const shardGeo = new THREE.ConeGeometry(0.11, 0.4, 4);') >= 0 && DUN.indexOf('new THREE.BoxGeometry(4.6, 1.33, 0.05)') >= 0
    && DUN.indexOf('const sp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, d.col === 0xfff2c4 ? 4 : 6)') >= 0);
  ok('킬·타격 SFX/진동 스로틀 — monsterHurt 70ms · monsterDie 70ms · hitVib 140ms · skill/dodge 140/120ms',
    DUN.indexOf("dgThrottle('mobHurt', 70)") >= 0 && DUN.indexOf("dgThrottle('mobDie', 70)") >= 0 && DUN.indexOf("dgThrottle('hitVib', 140)") >= 0
    && DUN.indexOf("dgThrottle('skillVib', 140)") >= 0 && DUN.indexOf("dgThrottle('dodgeVib', 120)") >= 0);
  ok('v151·v152 계약 보존 — dgKenneyFlash pick([\'flame_02\', \'flame_05\']) · dgSpawnRockBurst · dgBuildTelegraph · RingGeometry 5줄',
    DUN.indexOf("pick(['flame_02', 'flame_05'])") >= 0 && DUN.indexOf('function dgSpawnRockBurst(') >= 0 && DUN.indexOf('function dgBuildTelegraph(') >= 0
    && DUN.split('\n').filter(l => /new THREE\.RingGeometry\(/.test(l)).length === 5);
}

/* ================================================================ [2] 정적 — world */
section('[2] 정적 — petland-world.js: Sprite 는 호환 팩토리 내부 2곳뿐(런타임 미사용) · fx 3D 퍼사드');
{
  const cfxStart = WORLD.indexOf('W.createFX = function(scene){');
  const cfxEnd = WORLD.indexOf('function addClouds(');
  const sprites = [];
  { const re = /new THREE\.Sprite\(/g; let m; while ((m = re.exec(WORLD))) sprites.push(m.index); }
  ok('new THREE.Sprite( 는 W.createFX 내부 2곳뿐 — 그 밖 0 (글로우·불꽃·별가루·스파클 전부 3D)',
    sprites.length === 2 && sprites.every(i => i > cfxStart && i < cfxEnd), { n: sprites.length });
  const outsideMat = stripC(WORLD.slice(0, cfxStart) + WORLD.slice(cfxEnd)).match(/SpriteMaterial/g) || [];
  ok('W.createFX 밖 SpriteMaterial 0', outsideMat.length === 0, outsideMat.length);
  ok('v165 3D 헬퍼 — fx3dGlow · fx3dSpark · fx3dFlame · fx3dLpBurst · makeFx3D · fx3dThrottle',
    WORLD.indexOf('W.fx3dGlow = function(x, y, z, color, size, opacity, opt){') >= 0 && WORLD.indexOf('W.fx3dSpark = function(color, size, opt){') >= 0
    && WORLD.indexOf('W.fx3dFlame = function(x, y, z, color, size, opacity, opt){') >= 0 && WORLD.indexOf('W.makeFx3D = function(scene, base){') >= 0
    && WORLD.indexOf('W.fx3dThrottle = function(kind, ms){') >= 0);
  ok('프레임 예산 상수 — FX3D_BUDGET_HIGH = 5 · FX3D_BUDGET_LOW = 3 · 저사양 50% 캡', /const FX3D_BUDGET_HIGH = 5, FX3D_BUDGET_LOW = 3;/.test(WORLD) && WORLD.indexOf('if (fx3dLow()) n = Math.max(1, Math.round(n * 0.5));') >= 0);
  ok('필드·카페·결투장 fx = W.makeFx3D(sc, W.createFX(sc)) 3곳',
    (WORLD.match(/= W\.makeFx3D\(sc, W\.createFX\(sc\)\);/g) || []).length === 3 && WORLD.indexOf('Fd.fx = W.makeFx3D(sc, W.createFX(sc));') >= 0
    && WORLD.indexOf('Cf.fx = W.makeFx3D(sc, W.createFX(sc));') >= 0 && WORLD.indexOf('Ar.fx = W.makeFx3D(sc, W.createFX(sc));') >= 0);
  ok('글로우·불꽃·스파클 교체 배선 — addPetDecor mkGlow/mkSpark · dockLanterns · portalGlow · dungeonFlames · neon · lampGlows · sconce · braziers · snack · sparkleDust',
    WORLD.indexOf('const m = W.fx3dGlow(0, H * 0.5, 0, color, H * scale, op);') >= 0 && WORLD.indexOf('const mkSpark = (color, size) => { const m = W.fx3dSpark(color, size); g.add(m); out.sparks.push(m); return m; };') >= 0
    && WORLD.indexOf('const glow = W.fx3dGlow(lx, 1.1, lz, 0xffcf7a, 0.62, 0.16, { own: true, parent: sc });') >= 0
    && WORLD.indexOf('const portalGlow = W.fx3dGlow(0, 3.42, 0.35, 0x9d7aff, 1.0, 0.16, { own: true, parent: gateG });') >= 0
    && WORLD.indexOf('const fl = W.fx3dFlame(bx, 1.56, bz, 0xffa63a, 1.55, 0.9, { parent: gateG });') >= 0
    && WORLD.indexOf('const ng = W.fx3dGlow(0, 3.15, 0.35, 0x63f0ff, 0.7, 0.16, { own: true, parent: g });') >= 0
    && (WORLD.match(/W\.fx3dGlow\(x, 2\.(?:66|76), z, 0xffcf7a, (?:1\.9|2\.0), 0\.06, \{ own: true, parent: sc \}\)/g) || []).length === 2
    && WORLD.indexOf('const gl = W.fx3dGlow(sx, 2.74, sz, 0xffc878, 0.45, 0.15, { own: true, parent: sc });') >= 0
    && WORLD.indexOf('const fl = W.fx3dFlame(x, 0.8, z, 0xff9a2c, 1.4, 0.98, { parent: sc });') >= 0
    && WORLD.indexOf('const snGlow = W.fx3dGlow(0, 0, 0, 0xffd45e, 0.6, 0.16, { parent: snackG });') >= 0
    && WORLD.indexOf('const sp = W.fx3dSpark(0xffe9a8, 0.3, { own: true, opacity: 0.85 });') >= 0);
  ok('애니메이션 3D 정합 — portalGlow.rotation · dungeonFlames isMesh 분기 · sparkleDust material/scale 유지',
    WORLD.indexOf('Fd.portalGlow.rotation.y = t * 0.5; Fd.portalGlow.rotation.x = t * 0.23;') >= 0 && WORLD.indexOf('if (fq.isSprite || fq.isMesh) { fq.material.opacity = 0.82 + 0.16 * Math.sin(t * 11 + fi * 2.3);') >= 0
    && WORLD.indexOf('s.sp.material.opacity = 0.55 + 0.35 * Math.sin(Ar.t * 4 + s.ph); s.sp.scale.setScalar(0.26 + 0.08 * Math.sin(Ar.t * 5 + s.ph));') >= 0);
  ok('킬·타격 SFX/진동 스로틀 — rockHit 70/120ms · arenaClash 70ms · arenaHurt 140/140ms',
    WORLD.indexOf("W.fx3dThrottle('rockHitSfx', 70)") >= 0 && WORLD.indexOf("W.fx3dThrottle('rockHitVib', 120)") >= 0
    && WORLD.indexOf("W.fx3dThrottle('arenaClash', 70)") >= 0 && WORLD.indexOf("W.fx3dThrottle('arenaHurtSfx', 140)") >= 0 && WORLD.indexOf("W.fx3dThrottle('arenaHurtVib', 140)") >= 0);
  ok('지상 픽업 아이콘(petland-v101.js food-*)은 무접촉 유지', read('js/petland-v101.js').indexOf("'food-golden'") >= 0 && WORLD.indexOf('food-golden') < 0);
}

/* ================================================================ [3] 런타임 — 세계 3D 헬퍼 + 퍼사드 */
section('[3] 런타임(세계) — 실제 THREE + LowPolyVFX: 3D 메시 · 프레임 예산 고 5/저 3 · 충격파 3D');
function makeWorldFxEnv(low){
  const calls = { sparks: [], smoke: [], impact: [], shock: [], baseUpdate: 0 };
  const win = { THREE: THREE, CPL: {} };
  const sandbox = { window: win, console, Math, Date, Float32Array, Object, Array, String, Number, Boolean, isFinite, isNaN, JSON, performance };
  vm.createContext(sandbox);
  vm.runInContext(LOWPOLY, sandbox);
  const LP = win.LowPolyVFX;
  const W = win.CPL.W = { _geoCache: {}, _matCache: {}, quality: low ? 'low' : 'high', particleScale: low ? 0.5 : 1 };
  win.CPL.V143VFX = { impact(scene, type, x, z, o){ calls.impact.push({ type: type, x: x, z: z, o: o }); return { kind: 'crack' }; } };
  win.CPL.V144VFX = { shockwave(scene, x, z, o){ calls.shock.push({ x: x, z: z, o: o }); return o.r1 < 12 ? { kind: 'shock' } : null; } };
  const slice = WORLD.slice(WORLD.indexOf('const FX3D_BUDGET_HIGH = 5, FX3D_BUDGET_LOW = 3;'), WORLD.indexOf('/* ================================================================== 공용 FX (스프라이트 버스트 · 링) */'));
  vm.runInContext('const D = window.CPL, W = window.CPL.W, THREE = window.THREE;\nfunction sharedGeo(k, fn){ return W._geoCache[k] || (W._geoCache[k] = fn()); }\nfunction sharedMat(k, fn){ return W._matCache[k] || (W._matCache[k] = fn()); }\n' + slice + '\nthis.__fx = { makeFx3D: W.makeFx3D, fx3dGlow: W.fx3dGlow, fx3dSpark: W.fx3dSpark, fx3dFlame: W.fx3dFlame, fx3dThrottle: W.fx3dThrottle, fx3dLpBudget: fx3dLpBudget };', sandbox);
  return { win, W, LP, calls, fx: sandbox.__fx };
}
{
  const env = makeWorldFxEnv(false);
  const g1 = env.fx.fx3dGlow(1, 2, 3, 0xffcf7a, 1.9, 0.6);
  const g2 = env.fx.fx3dGlow(4, 5, 6, 0xffcf7a, 1.9, 0.6);
  const g3 = env.fx.fx3dGlow(0, 0, 0, 0xffcf7a, 1.9, 0.6, { own: true });
  ok('fx3dGlow — THREE.Mesh(isMesh · isSprite 아님) · NormalBlending(v166 화이트아웃 제거) · transparent · depthWrite false', g1 && g1.isMesh === true && !g1.isSprite && g1.material.blending === THREE.NormalBlending && g1.material.transparent === true && g1.material.depthWrite === false && g1.material.opacity === 0.6 && g1.scale.x === 1.9, { x: g1 && g1.position.x });
  ok('fx3dGlow — 같은 색|투명도는 지오메트리·재질 공유(드로우 상태 1) · own:true 는 재질 별도', g1.geometry === g2.geometry && g1.material === g2.material && g3.material !== g1.material && g3.geometry === g1.geometry);
  const s1 = env.fx.fx3dSpark(0xffe9a8, 0.3), s2 = env.fx.fx3dSpark(0xffe9a8, 0.2);
  ok('fx3dSpark — Octahedron 각진 결정 메시 · 재질 공유 · 스케일 0.3', s1.isMesh === true && s1.geometry.type === 'OctahedronGeometry' && s1.material === s2.material && s1.scale.x === 0.3, s1.geometry.type);
  const f1 = env.fx.fx3dFlame(0, 1.56, 0, 0xffa63a, 1.55, 0.9);
  ok('fx3dFlame — ConeGeometry 원뿔 불꽃 메시(y=0 바닥 기준 translate) · userData.base 보존', f1.isMesh === true && f1.geometry.type === 'ConeGeometry' && f1.userData.base === 1.55 && f1.material.opacity === 0.9, f1.geometry.type);

  /* 프레임 예산 — 고사양 5 / 저사양 3 */
  const base = { update(dt){ env.calls.baseUpdate++; } };
  const fx = env.fx.makeFx3D(new THREE.Scene(), base);
  let made = 0;
  for (let i = 0; i < 20; i++) made += fx.burst(0, 1, 0, { color: 0xffe08a, count: 8 }) | 0;
  const sp = env.LP.stats();
  ok('makeFx3D.burst 20연타(고사양) — 프레임 예산 고 5회만 3D 파편(LowPolyVFX.sparks) 생성', fx._lpFrameN === 5 && sp.spawned.sparks > 0 && sp.spawned.sparks <= 5 * 8, { frameN: fx._lpFrameN, spawned: sp.spawned.sparks });
  fx.update(0.016);
  ok('update() — 예산 리셋 + base.update 위임(V143VFX update 경로)', fx._lpFrameN === 0 && env.calls.baseUpdate === 1);
  const before = env.LP.stats().spawned.sparks;
  fx.burst(0, 1, 0, { color: 0xffe08a, count: 6 });
  ok('리셋 후 다음 프레임 버스트 재허용', env.LP.stats().spawned.sparks > before);
  fx._lpFrameN = 99;
  const beforeForce = env.LP.stats().spawned.sparks;
  fx.burst(0, 1, 0, { color: 0xffe08a, count: 10, force: true });
  ok('force:true — 프레임 예산 우회(보스·정예 강조)', env.LP.stats().spawned.sparks > beforeForce && fx._lpFrameN === 99);
  /* 충격파 방향 — 큰 충격 crack · 중형 shockwave · 소형 파편만 */
  fx._shockFrameN = 0;
  fx.ring(1, 2, { color: 0xffd45e, r0: 0.4, r1: 4.2, life: 0.5 });
  ok('ring(r1 4.2 · life 0.5) — 3D 균열 데칼 V143VFX.impact(crack)', env.calls.impact.length === 1 && env.calls.impact[0].type === 'crack' && env.calls.impact[0].x === 1 && env.calls.impact[0].z === 2);
  fx._shockFrameN = 0;
  fx.ring(3, 4, { color: 0x5fd8ff, r0: 0.3, r1: 3.2, life: 0.8 });
  ok('ring(r1 3.2 · life 0.8) — 3D 아크 리본 충격파 V144VFX.shockwave', env.calls.shock.length === 1 && env.calls.shock[0].x === 3 && env.calls.shock[0].z === 4 && env.calls.shock[0].o.r1 === 3.2);
  fx._shockFrameN = 0;
  const impBefore = env.calls.impact.length;
  fx.ring(5, 6, { color: 0xffd45e, r0: 0.2, r1: 1.6, life: 0.35 });
  ok('ring(소형 r1 1.6) — 균열·리본 없이 3D 파편만', env.calls.impact.length === impBefore && env.calls.shock.length === 1);
  FX_LOW: {
    const lo = makeWorldFxEnv(true);
    const lfx = lo.fx.makeFx3D(new THREE.Scene(), null);
    for (let i = 0; i < 20; i++) lfx.burst(0, 1, 0, { color: 0xffe08a, count: 8 });
    ok('저사양(quality low) — 예산 저 3회 · 생성량 50% 캡', lfx._lpFrameN === 3 && lo.W.quality === 'low' && lo.LP.stats().spawned.sparks <= 3 * 4, { frameN: lfx._lpFrameN, spawned: lo.LP.stats().spawned.sparks });
    ok('저사양 ring 중형 — shockwave + 파편 예산', (() => { lfx._shockFrameN = 0; lfx.ring(0, 0, { r1: 2.6, life: 0.5 }); return lo.calls.shock.length === 1; })());
  }
  let a = env.fx.fx3dThrottle('t1', 60), b = env.fx.fx3dThrottle('t1', 60), c = null;
  const t0 = Date.now(); while (Date.now() - t0 < 75) {}
  c = env.fx.fx3dThrottle('t1', 60);
  ok('fx3dThrottle — 같은 창 즉시 재호출 차단 · 창 경과 후 허용', a === true && b === false && c === true, [a, b, c]);
}

/* ================================================================ [4] 런타임 — 던전 */
section('[4] 런타임(던전) — 실제 LowPolyVFX + petland-dungeon.js: 3D 퍼사드 · Sakuga 3D · 미탑재 폴백');
function fakeStyle(){ return { setProperty() {}, removeProperty() {} }; }
function makeDungeonEnv(withLP){
  const log = { sakPlay: [], sakHit: 0, sakRemove: 0, sfxHurt: 0, sfxDie: 0, shock: 0, impact: 0 };
  const doc = { readyState: 'complete', getElementById(){ return null; }, querySelector(){ return null; },
    createElement(){ return { style: {}, width: 0, height: 0, getContext(){ return null; }, classList: { add() {}, remove() {}, contains(){ return false; } }, setAttribute() {}, appendChild() {} }; },
    addEventListener() {}, body: { classList: { contains(){ return false; }, add() {}, remove() {} } }, documentElement: { style: fakeStyle() } };
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, RegExp, Set, Map, isFinite, isNaN, parseInt, parseFloat, Float32Array, document: doc,
    setTimeout(){ return 0; }, clearTimeout(){}, addEventListener() {}, removeEventListener() {}, navigator: {}, innerWidth: 390, innerHeight: 844,
    performance: { now(){ return Date.now(); } }, THREE: THREE };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = { W: {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };
  vm.createContext(sandbox);
  if (withLP) vm.runInContext(LOWPOLY, sandbox);
  vm.runInContext(DUN, sandbox);
  const D = sandbox.CPL, W = D.W, G = W.dungeon;
  D.app = { mode: 'dungeon', exitDungeon(){ return true; } };
  D.game = { coins: 0, settings: { vibration: false }, hero: { cls: 'knight' }, dungeon: { floor: 1, bossDefeated: false, cleared: 0, rareUnlocked: false } };
  D.UI = { toast(){}, say(){}, alert: { clear(){}, show(){} }, refreshHud(){}, updateHeroStatus(){}, updateEmotes(){}, dungeonHudTick: null };
  D.Sakuga = { play(sc, name, o){ log.sakPlay.push(name); return { mock: 1, name: name }; }, hit(){ log.sakHit++; }, remove(){ log.sakRemove++; return true; }, palForClass(){ return 'azure_steel'; } };
  D.V143S = {};
  D.HERO_CLASSES = { knight: { ko: '기사', color: '#bfe0ff', icon: 'knight' } };
  D.dungeonBossReward = (floor) => ({ first: false, floor: floor, nextFloor: floor + 1, coins: 160, evoGold: 1, treats: 2, pet: null });
  D.addHeroXp = () => ({ ups: false, lvl: 5 });
  D.V144VFX = { ultimate(){ return {}; }, shockwave(){ log.shock++; return {}; }, createSparkBurst(){}, strike(){}, update(){} };
  D.V143VFX = { impact(sc, type){ log.impact++; return { kind: 'crack' }; }, update(){} };
  const bang = { hurt(){}, thud(){}, clash(){}, hit(){}, spell(){}, ult(){}, whoosh(){}, rest(){}, click(){}, uiOpen(){}, uiConfirm(){}, text(){}, coin(){}, jingleWin(){}, jingleLevel(){}, jingleJackpot(){}, bossFanfare(){}, victory(){}, roar(){}, monsterHurt(){ log.sfxHurt++; }, monsterDie(){ log.sfxDie++; } };
  sandbox.GameAudio = bang;
  W.onDungeonClear = () => {}; W.onDungeonDown = () => {}; W.spawnWildPets = () => {}; W.faceNearestEnemy = () => {};
  W.heroGear = () => ({ cls: 'knight', ko: '기사', icon: 'knight', skill: '방패 강타', atk: 20, range: 2.6 });
  W.spawnDashGhost = () => {}; W.updateDashGhosts = () => {}; W.lockTarget = () => {}; W.getLockedTarget = () => null;
  W.heroDamageTaken = (p, d) => d;
  W.ASSETS = { vfx: {} };
  for (const nm of ['flare_01', 'light_01', 'flame_02', 'flame_05', 'spark_07', 'spark_04', 'spark_01', 'star', 'smoke_03', 'magic_01', 'twirl_01', 'star_06', 'star_08', 'star_01']) W.ASSETS.vfx[nm] = new THREE.Texture();
  const mkRoom = (i, type, ko) => ({ id: i, type: type, ko: ko, x: i === 11 ? 0 : i * 30, z: i === 11 ? -84 : 0, r: i === 11 ? 36 : 16, h: 8, visited: true, cleared: true, mobs: [] });
  G.scene = new THREE.Scene();
  G.rooms = []; for (let i = 0; i < 12; i++) G.rooms.push(mkRoom(i, i === 0 ? 'entry' : i === 11 ? 'boss' : 'hall', '석실 ' + i));
  G.rooms[0].x = 0; G.rooms[0].z = 0;
  G.edges = []; G.layoutMeta = null; G.floor = 1; G.theme = { key: 'stone', ko: '고대 석실' };
  G.traps = []; G.fountains = []; G.chests = []; G.torches = []; G.skulls = 0; G.braziers = [];
  G.state = 'play'; G.roomNow = 11; G.t = 10; G.combo = 0; G.bestCombo = 0; G.comboT = 0;
  G.skillCd = 0; G._v143Cd = [0, 0, 0]; G._v143UltCd = 0; G.dodgeT = 0; G.dodgeCd = 0; G.hitstopT = 0; G.camShake = 0; G.heroSquash = 0; G.heroReactT = 0;
  G.player = { x: 0, z: -70, facing: Math.PI, hp: 180, maxHp: 180, vx: 0, vz: 0, jumpY: 0, jumpVy: 0, atkCd: 5, speed: 0 };
  G.hero = null; G.canWalk = () => true; G.runRewards = { coins: 0, chests: 0, mobs: 0 };
  G.fx = { burst(){}, ring(){}, update(){} };
  G.cam = { fov: 60, aspect: 1, position: new THREE.Vector3(0, 12, -60), lookAt(){}, updateProjectionMatrix(){} };
  G.playerLight = { position: { x: 0, y: 0, z: 0, set(x, y, z){ this.x = x; this.y = y; this.z = z; } } };
  G.camDist = 15; G.camPitch = 0.96; G.camYaw = 0; G.touched = 0; G.bossCam = 0; G.mapT = 999; G.mapBig = false;
  G.victory = null; G.clearStats = null; G.downInfo = null; G.portal = null; G.slowmoT = 0; G.rageWarn = null; G.teleRing = null; G.bossIntro = null;
  G.mobs = [];
  G.boss = { alive: true, hp: 1000, maxHp: 1000, x: 0, z: -84, homeX: 0, homeZ: -84, state: 'idle', phase2: false, mats: [], tele: null, counterUsed: false, t: 0, spd: 4, actions: {}, action: null, mixer: null, glow: null, group: { position: { set(){} }, rotation: { y: 0, z: 0 }, scale: { setScalar(){} }, visible: true }, flashT: 0, model: null };
  G.lastLp = null;
  return { sandbox, D, W, G, log, LP: sandbox.LowPolyVFX || null };
}
{
  /* --- LowPolyVFX 탑재: 전투·보스 격파가 전부 3D 로 나가고 D.Sakuga.play 0 --- */
  const e = makeDungeonEnv(true);
  const W = e.W, G = e.G, log = e.log, LP = e.LP;
  ok('LowPolyVFX 공존 · v165 QA 진입점(dungeonMakeFx3D · dungeonSak3D · dungeonLowFx · dungeonThrottle)', !!LP && typeof W.dungeonMakeFx3D === 'function' && typeof W.dungeonSak3D === 'function' && typeof W.dungeonLowFx === 'function' && typeof W.dungeonThrottle === 'function');

  /* 퍼사드 프레임 예산 */
  const fx = W.dungeonMakeFx3D(null);
  ok('G.fx 퍼사드 — isFx3D · burst/ring/lure/update', fx.isFx3D === true && typeof fx.burst === 'function' && typeof fx.ring === 'function' && typeof fx.lure === 'function' && typeof fx.update === 'function');
  for (let i = 0; i < 20; i++) fx.burst(0, 1, 0, { color: 0xffe08a, count: 8 });
  let st = LP.stats();
  ok('던전 퍼사드 burst 20연타 → 프레임 예산 고 5회(LowPolyVFX.sparks 생성) · Sprite 생성 0', G._lpFrameN === 5 && st.spawned.sparks > 0 && st.spawned.sparks <= 40 && !G.scene.children.some(c => c.isSprite || c.type === 'Sprite'), { frameN: G._lpFrameN, spawned: st.spawned.sparks });
  fx.update(0.016);
  ok('퍼사드 update() — 예산 리셋', G._lpFrameN === 0 && G._shockFrameN === 0);
  G._shockFrameN = 0; fx.ring(2, 3, { color: 0x5fd8ff, r0: 0.5, r1: 6.8, life: 0.8 });
  ok('던전 ring(r1 6.8 · life 0.8) — 3D 아크 리본 충격파 V144VFX.shockwave', log.shock === 1, { shock: log.shock });
  G._shockFrameN = 0; const impD0 = log.impact; fx.ring(2, 4, { color: 0xffd45e, r0: 0.4, r1: 4.6, life: 0.5 });
  ok('던전 ring(r1 4.6 · life 0.5) — 3D 균열 데칼 V143VFX.impact(crack)', log.impact === impD0 + 1);
  G._shockFrameN = 0; fx.ring(2, 3, { color: 0xffe08a, r0: 0.2, r1: 1.6, life: 0.35 });
  ok('던전 ring(소형 r1 1.6) — 리본 없이 3D 파편만', log.shock === 1 && LP.stats().spawned.sparks > 0);

  /* Sakuga 3D 라우팅 */
  const sc = G.scene;
  const r1 = W.dungeonSak3D(sc, 'slash_horizontal', { x: 0, y: 1.15, z: -70, pal: 'azure_steel', size: 2.6, rot: 0.08 });
  ok('dgSak3D(slash_horizontal) → 3D 초승달 리본(LowPolyVFX.slashRibbon) · true', r1 === true && LP.stats().ribbons > 0, LP.stats().ribbons);
  const r2 = W.dungeonSak3D(sc, 'critical_hit', { x: 0, y: 1.2, z: -70, pal: 'impact_amber', size: 3.6 });
  ok('dgSak3D(critical_hit) → 3D 파편 · true', r2 === true);
  const shockBefore = log.shock;
  const r3 = W.dungeonSak3D(sc, 'charge_aura', { x: 0, y: 3.2, z: -84, pal: 'crimson_fury', size: 11.5, loop: true });
  ok('dgSak3D(charge_aura) → 3D 파편(지속 빌보드 없음) · true', r3 === true && log.shock === shockBefore);

  /* 보스 격파 — ko_finisher 3D · D.Sakuga.play 0 · flashFx 3D Mesh · 씬 Sprite 0 */
  G.state = 'play'; G.boss.alive = true; G.boss.hp = 5; G.boss.maxHp = 1000; G.boss.x = 0; G.boss.z = -84; G.boss.tele = null;
  G.player.x = 0; G.player.z = -70; G.player.hp = 180; G.slowmoT = 0; G.hitstopT = 0; G.victory = null; G._lpFrameN = 0;
  log.sakPlay.length = 0;
  const res = W.dungeonHitBoss(30);
  ok('보스 격파 — D.Sakuga.play 0회(LP 탑재 시 ko_finisher·ground_slam 모두 3D) · 3D shockwave 호출', !!res && log.sakPlay.length === 0 && log.shock >= 1, log.sakPlay);
  ok('보스 격파 — LowPolyVFX 3D holy 폭발·기둥 생성 · flashFx 3D Mesh(Sprite 0)', G.lastLp && G.lastLp.where === 'bossKill' && LP.stats().pillars === 1 && (G.flashFx || []).length >= 1 && G.flashFx.every(f => f.sp.isMesh === true && !f.sp.isSprite), { lp: G.lastLp && G.lastLp.where, pillars: LP.stats().pillars, flash: (G.flashFx || []).length });
  let spriteN = 0, meshN = 0, lightN = 0;
  G.scene.traverse(o => { if (o.isSprite) spriteN++; if (o.isMesh) meshN++; if (o.isPointLight) lightN++; });
  ok('보스 격파 후 던전 씬 Sprite 0 (flashFx 메시·LowPolyVFX·rockBurst 전부 3D Mesh)', spriteN === 0 && meshN > 0, { spriteN, meshN, lightN });

  /* 몹 피해 SFX 70ms 스로틀 — 한 프레임 다수 타격에도 monsterHurt ≤ 1 */
  const m1 = { idx: 1, x: 0, z: -70.5, room: 11, role: 'grunt', alive: true, hp: 500, maxHp: 500, aggro: false, state: 'idle', windup: 0, swingT: 0, RT: { h: 1.4 }, mats: [], acts: {}, cur: 'idle' };
  const m2 = { idx: 2, x: 1.2, z: -70.5, room: 11, role: 'grunt', alive: true, hp: 500, maxHp: 500, aggro: false, state: 'idle', windup: 0, swingT: 0, RT: { h: 1.4 }, mats: [], acts: {}, cur: 'idle' };
  G.mobs = [m1, m2]; G.state = 'play'; G.boss.alive = false; G.player.facing = Math.PI;
  log.sfxHurt = 0; W.dungeonThrottle('_reset', 0);
  W.dungeonDealAoe(0, -70, 3.0, 10, {});
  ok('몹 2마리 동시 피해 — monsterHurt SFX 1회(70ms 스로틀) · dgThrottle 직접 계약(즉시 재호출 false)', log.sfxHurt === 1 && W.dungeonThrottle('v165-probe', 60) === true && W.dungeonThrottle('v165-probe', 60) === false, { sfxHurt: log.sfxHurt });
}
{
  /* --- LowPolyVFX 미탑재: 안전 강등 — dgSak3D false · D.Sakuga 폴백(ko_finisher) 유지 --- */
  const e = makeDungeonEnv(false);
  const W = e.W, G = e.G, log = e.log;
  const ok3d = W.dungeonSak3D(G.scene, 'slash_horizontal', { x: 0, y: 1.15, z: 0, pal: 'azure_steel', size: 2.6 });
  ok('LowPolyVFX 미탑재 — dgSak3D false (안전 강등)', ok3d === false);
  G.state = 'play'; G.boss.alive = true; G.boss.hp = 5; G.boss.maxHp = 1000; G.boss.x = 0; G.boss.z = -84; G.boss.tele = null;
  log.sakPlay.length = 0;
  const res = W.dungeonHitBoss(30);
  ok('LowPolyVFX 미탑재 — 보스 격파는 기존 D.Sakuga.play(ko_finisher·ground_slam) 폴백 (예외 0 · v151 계약)', !!res && log.sakPlay.indexOf('ko_finisher') >= 0 && log.sakPlay.indexOf('ground_slam') >= 0, log.sakPlay);
  G._bossAura = { mockAura: 1 }; log.sakRemove = 0;
  W.dungeonSak(G.scene, 'charge_aura', { x: 0, y: 3, z: -84 });
  ok('미탑재 — dgSak 은 D.Sakuga.play 폴백 반환', log.sakPlay[log.sakPlay.length - 1] === 'charge_aura');
}

console.log('\n=== v165 no2d dungeon/world 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
