/* ⚡ v165 병렬 2 — 팡팡 러시! · 오션 먹방! · 야생(wild-v93) 잔여 2D Sprite/Sakuga 전수 소탕 검증
   실행: node tests/v165-no2d-rush-aqua.test.js   (Node + jsdom + lib/three.min.js + @napi-rs/canvas · 결정적)
   검증:
     [1] 구문 · SAVE_KEY/SAVE_VERSION 불변 · index.html 무접촉
     [2] 정적 — 팡팡 러시!(petland-arcade.js): Sprite/SpriteMaterial 0 · D.Sakuga.play 0 · 3D 헬퍼/예산/퍼사드
     [3] 정적 — 오션 먹방!(petland-v108-aqua3d.js): Sprite/SpriteMaterial 0 · 기포 InstancedMesh · 3D 발광
     [4] 정적 — 야생(petland-wild-v93.js): Sprite/SpriteMaterial 0 · Sakuga 0 · portalGlow 3D
     [5] 런타임 — 3D 헬퍼 단위(실제 THREE r149): Glow/Star/Flame/Icon = Mesh(공유 지오/재질) · 프레임 예산 5/3 · Sakuga→리본/파편
     [6] 런타임 — 팡팡 러시! 실제 씬: Sprite 0장 · 3D 대체 메시 · Sakuga 2D 0회 · 150프레임 무사고 · 정리 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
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
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const THREE = require(P('lib/three.min.js'));

const ARC = read('js/petland-arcade.js');
const AQ = read('js/petland-v108-aqua3d.js');
const WILD = read('js/petland-wild-v93.js');
const HTML = read('index.html');

/* ================================================================ [1] 구문 · 불변 */
section('[1] 구문 · SAVE 불변 · index.html 무접촉');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-arcade.js', 'js/petland-v108-aqua3d.js', 'js/petland-wild-v93.js', 'tests/v165-no2d-rush-aqua.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — arcade · aqua3d · wild-v93 · 테스트', syn, msg);
  const CORE = read('js/petland-v96-core.js'), DATA = read('js/petland-data.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (core 37 · data 24)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) && /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(DATA) && /D\.SAVE_VERSION\s*=\s*24\s*;/.test(DATA));
  ok('수정 3파일에 SAVE_KEY/SAVE_VERSION 대입 0', [ARC, AQ, WILD].every(s => !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(s)));
  ok('index.html = v165 통합 릴리스 해시 그대로 (캐시버스터 165 승격 · 스크립트/링크 변경 0)', sha('index.html') === '893bd79fae966524be687364e67630deb7452480d66bcc54ab8bb4a5fa5a7ce3', sha('index.html'));
  ok('무접촉 파일 존재 — js/petland-dungeon.js · js/petland-world.js', fs.existsSync(P('js/petland-dungeon.js')) && fs.existsSync(P('js/petland-world.js')));
}

/* ================================================================ [2] 정적 — 팡팡 러시! */
section('[2] 정적 — 팡팡 러시!(petland-arcade.js) 2D Sprite/Sakuga 잔여 0');
{
  const RS = ARC.indexOf('function rushWeaponProp(wid){');
  const RE = ARC.indexOf('function startPetdoku(');
  const RUSH = ARC.slice(RS, RE);
  ok('러시 구간 추출(rushWeaponProp ~ startPetdoku)', RS > 0 && RE > RS && RUSH.length > 100000, RUSH.length);
  ok('러시 구간 new THREE.Sprite / new window.THREE.Sprite 0', !/new\s+(?:window\.)?THREE\.Sprite\(/.test(RUSH));
  ok('러시 구간 SpriteMaterial 0', RUSH.indexOf('SpriteMaterial') < 0);
  ok('러시 구간 D.Sakuga.play / D.Sakuga.hit 0', RUSH.indexOf('D.Sakuga.play(') < 0 && RUSH.indexOf('D.Sakuga.hit(') < 0);
  ok('전체 arcade.js THREE.Sprite / SpriteMaterial 0 (몬스터 웨이브! v164 · 러시 v165)', !/new\s+(?:window\.)?THREE\.Sprite\(/.test(ARC) && ARC.indexOf('SpriteMaterial') < 0);
  ok('3D 헬퍼 — rush3dGlow/Star/Flame/Icon + 공유 지오/재질', /function rush3dGeo\(kind\)\{/.test(ARC) && /function rush3dMat\(color, opacity, own\)\{/.test(ARC) && /function rush3dGlow\(color, opacity, size, opt\)\{/.test(ARC) && /function rush3dStar\(color, opacity, size, opt\)/.test(ARC) && /function rush3dFlame\(color, opacity, size, opt\)/.test(ARC) && /function rush3dIcon\(tex, size, opt\)\{/.test(ARC) && /rush3dSharedGeo/.test(ARC) && /rush3dSharedMat/.test(ARC) && /function rush3dDisposeTree\(root\)/.test(ARC));
  ok('프레임 예산 상수(고 5 / 저 3) · rushLp3D · rushMakeFx3D', /const RUSH_FX3D_BUDGET_HIGH = 5, RUSH_FX3D_BUDGET_LOW = 3;/.test(ARC) && /function rushLp3D\(R, x, y, z, color, k, force\)\{/.test(ARC) && /function rushMakeFx3D\(R, base\)\{/.test(ARC));
  ok('R.fx = rushMakeFx3D(R, W.createFX(sc)) — 스프라이트 풀 폐지 퍼사드', ARC.indexOf('R.fx = rushMakeFx3D(R, W.createFX(sc));') >= 0 && ARC.indexOf('R.fx = W.createFX(sc);') < 0);
  ok('updateRush 프레임 시작 _lpFrameN 리셋 · fx.update 리셋', /R\._trailFxN = 0; R\._sparkFxN = 0; R\._lpFrameN = 0;/.test(ARC) && /update\(dt\)\{ R\._lpFrameN = 0; if \(base && base\.update\) base\.update\(dt\); \}/.test(ARC));
  ok('Sakuga 2D → rushSak3D(3D 리본·파편) — 진화 연출 배선', /function rushSak3D\(R, effect, o\)\{/.test(ARC) && /rushSak3D\(R, 'slash_spin', \{ x: R\.squadX, y: 1\.5, z: 0\.4, color: wp\.col/.test(ARC) && /rushSak3D\(R, 'charge_aura', \{ x: R\.squadX, y: 1\.1, z: 0\.5, color: wp\.col/.test(ARC) && /LP\.slashRibbon\(/.test(ARC));
  ok('무기 소품·손끝 글로우 8종 → rush3dGlow', (RUSH.match(/rush3dGlow\(0x[0-9a-f]+, 0x?[0-9.]+, [0-9.]+, \{ y: [0-9.]+, parent: g \}\)/g) || []).length >= 7 && /rush3dGlow\(wcol, 0\.16, 0\.4, \{ x: 0, y: 0\.92, z: 0\.04, parent: wobj \}\)/.test(ARC));
  ok('톱날·보너스 벽·압박 장벽 글로우 → 3D', /rush3dGlow\(0xff7a3a, 0\.16, 0\.7, \{ x: 0, y: 0, z: -0\.1, parent: g \}\)/.test(ARC) && /rush3dGlow\(0xffd23a, 0\.14, 2\.4, \{ y: 1\.7, z: -0\.35, parent: g \}\)/.test(ARC) && /rush3dGlow\(0xff3a2a, 0\.16, 1, \{ y: 1\.2, z: 0\.5, parent: g, scale3: \[3\.6, 1\.35, 1\.5\] \}\)/.test(ARC));
  ok('게이트 광휘 2 + 트윙클 6 → 3D(rush3dGlow·rush3dStar)', /const gl1 = rush3dGlow\(rushGateColors\(a\), 0\.16, 1\.25, \{ y: 1\.24, z: -0\.14, parent: g, own: true \}\);/.test(ARC) && /const gl2 = rush3dGlow\(rushGateColors\(b\), 0\.16, 1\.25, \{ y: 1\.24, z: -0\.14, parent: g, own: true \}\);/.test(ARC) && /const tw = rush3dStar\(0xffffff, 0, 0\.4, \{ parent: g, own: true, renderOrder: 5 \}\);/.test(ARC));
  ok('드럼통 별·심지 글로우 · 오크통 글로우/아이콘 판 · 비행 보상 → 3D', /const mark = rush3dStar\(0xfff06a, 0\.95, 0\.62, \{ y: 0\.55, z: 0\.48, parent: g \}\);/.test(ARC) && /const fuse = rush3dGlow\(0xffc04a, 0\.18, 0\.42, \{ y: 1\.2, parent: g, own: true \}\);/.test(ARC) && /const halo = rush3dGlow\(bomb \? 0xff4a22 : 0x54ff32, bomb \? 0\.18 : 0\.16, bomb \? 0\.86 : 0\.82, \{ y: _iw - 0\.02, z: -0\.04, parent: g \}\);/.test(ARC) && /const icon = rush3dIcon\(rwTex, bomb \? 1\.86 : 1\.72, \{ y: _iw, z: 0\.02, parent: g, renderOrder: 9 \}\);/.test(ARC) && /const sp = rush3dIcon\(rushRewardTex\(rw\), 1\.78, \{ x: h\.x, y: iy, z: h\.z \+ 0\.1, renderOrder: 10 \}\); R\.scene\.add\(sp\);/.test(ARC) && /const hsp = rush3dGlow\(0x5dff3a, 0\.16, 0\.82, \{ x: h\.x, y: iy, z: h\.z \+ 0\.1, renderOrder: 9, own: true \}\); R\.scene\.add\(hsp\);/.test(ARC));
  ok('횃불 불꽃 · 지평선 구름 · 무기 오라 · 마법 기둥 · 마력탄 · 별 풀 · 보스 오라 · 머즐 별 · 풍경 불꽃 → 3D', /rush3dFlame\(0xffb060, 0\.9, 1\.6, \{ x: i % 2 \? 5\.6 : -5\.6, y: 2\.5, z: 4 - \(i >> 1\) \* 18, parent: sc \}\)/.test(ARC) && /const sp = new window\.THREE\.Mesh\(rush3dGeo\('cloud'\), new window\.THREE\.MeshBasicMaterial\(\{/.test(ARC) && /const wa = rush3dGlow\(0xffb23a, 0\.14, 1\.05, \{ y: 0\.95, z: 0\.7, parent: sc, own: true \}\);/.test(ARC) && /rush3dGlow\(sd > 0 \? 0x63d8ff : 0xffc531, 0\.16, 0\.55, \{ x: sd \* 4\.55, y: 1\.72, z: z, parent: sc \}\)/.test(ARC) && /rush3dGlow\(0xFF2D6F, 0\.16, 0\.6, \{ parent: grp \}\);/.test(ARC) && /const sp = rush3dStar\(0xffe066, 0, 0\.01, \{ y: -60, parent: sc, own: true, renderOrder: 5 \}\); R\.starPool\.push\(\{ sp, t: 0 \}\);/.test(ARC) && /const bAura = rush3dGlow\(0xff5a24, 0\.14, 1\.8, \{ y: 1\.5, parent: R\.bossGroup \}\);/.test(ARC) && /const sp = rush3dStar\(0xfff3c0, 0, 0\.01, \{ z: -0\.12, parent: grp, own: true, renderOrder: 9 \}\);/.test(ARC) && /const fl = rush3dFlame\(0xffb060, 0\.95, 1\.5, \{ x: sd \* 6\.05, y: 3\.4, z: z, parent: sc, own: true \}\); S\.flames\.push\(fl\);/.test(ARC) && /const gl = rush3dGlow\(0xffa64a, 0\.16, 1\.0, \{ x: sd \* 6\.05, y: 3\.4, z: z, parent: sc, own: true \}\); S\.flames\.push\(gl\);/.test(ARC));
  ok('아이콘 판 회전 = mesh.rotation.z · 별 풀 = rotation.z · 오라 스케일 균일 3축', ARC.indexOf('h.icon.material.rotation') < 0 && /h\.icon\.rotation\.z = Math\.sin\(t \* 2\.4 \+ h\.bob\) \* 0\.07;/.test(ARC) && /s\.sp\.rotation\.z \+= dt \* 3;/.test(ARC) && ARC.indexOf('s.sp.material.rotation') < 0 && /R\.weaponAura\.scale\.set\(ws, ws, ws\);/.test(ARC) && /h\.halo\.scale\.set\(hs, hs, hs\);/.test(ARC));
  ok('정리 경로 — 공유 지오/재질 dispose 제외(rushDisposeObj · disposeGate · disposeHazard · 보너스/압박 벽)', /if \(o\.geometry && !rush3dSharedGeo\(o\.geometry\)\) \{ try \{ o\.geometry\.dispose\(\); \} catch \(e\) \{\} \}/.test(ARC) && /if \(g\.glows\) g\.glows\.forEach\(gl => \{ if \(gl\.material && !rush3dSharedMat\(gl\.material\)\) gl\.material\.dispose\(\); \}\);/.test(ARC) && /rush3dDisposeTree\(h\.group\);/.test(ARC) && /rush3dDisposeTree\(B\.group\);/.test(ARC) && /rush3dDisposeTree\(P\.group\);/.test(ARC));
  ok('createFX 호출은 퍼사드 기반 1곳뿐(스프라이트 burst 0)', (ARC.match(/= rushMakeFx3D\(R, W\.createFX\(sc\)\);/g) || []).length === 1 && ARC.indexOf('R.fx = W.createFX(sc);') < 0 && ARC.indexOf('S.fx = W.createFX(sc);') < 0);
}

/* ================================================================ [3] 정적 — 오션 먹방! */
section('[3] 정적 — 오션 먹방!(petland-v108-aqua3d.js) 2D Sprite 잔여 0');
{
  ok('new THREE.Sprite / new window.THREE.Sprite 0', !/new\s+(?:window\.)?THREE\.Sprite\(/.test(AQ));
  ok('SpriteMaterial 0', AQ.indexOf('SpriteMaterial') < 0);
  ok('3D 헬퍼 — aq3dGeo/Mat/Mesh + 세션 종료 지오 정리', /function aq3dGeo\(kind\)\{/.test(AQ) && /function aq3dMat\(color, opacity\)\{/.test(AQ) && /function aq3dMesh\(kind, color, opacity, size, renderOrder\)\{/.test(AQ) && /function aq3dDisposeGeos\(\)\{/.test(AQ) && /try \{ aq3dDisposeGeos\(\); \} catch \(e\) \{\}/.test(AQ));
  ok('기포 124장 → InstancedMesh 1콜(3D 다면체 · instanceColor 명도 페이드)', /A3\.bubbleCap = 124;/.test(AQ) && /new THREE\.InstancedMesh\(trackGeo\(new THREE\.IcosahedronGeometry\(0\.5, 1\)\), bubMat, A3\.bubbleCap\)/.test(AQ) && /bim\.setMatrixAt\(i, _bsc\.m4\)/.test(AQ) && /bim\.setColorAt\(i, _bsc\.c\)/.test(AQ) && /if \(bim\.count !== bi\) \{ bim\.count = bi; bim\.visible = bi > 0; \}/.test(AQ) && AQ.indexOf('const sp = new THREE.Sprite(m)') < 0);
  ok('방패 파편 12 → 3D 팔각 결정(aqd3dGeo shard) · own 재질', /function aq3dShardBurstSetup\(\)\{/.test(AQ) && /const sp = new THREE\.Mesh\(aq3dGeo\('shard'\), m\); sp\.visible = false; sp\.renderOrder = 7; A3\.scene\.add\(sp\);/.test(AQ));
  ok('수면 반짝임 22 · 변종 스파클 3 → 3D 팔각 별', /const sm = trackMat\(aq3dMat\(0xffffff, 0\)\); const sp = new THREE\.Mesh\(aq3dGeo\('star'\), sm\);/.test(AQ) && /const sm = trackMat\(aq3dMat\(0xFFD14D, 0\)\); const sp = new THREE\.Mesh\(aq3dGeo\('star'\), sm\);/.test(AQ));
  ok('플레이어 후광·특수 아이템 후광·황금 오라·라이벌 오라 → 3D 발광 메시', /A3\.skinSprite = new THREE\.Mesh\(aq3dGeo\('orb'\), sm\);/.test(AQ) && /const halo = aq3dMesh\('orb', 0xffe2a0, 0\.14, 1, 5\);/.test(AQ) && /const gs = new THREE\.Mesh\(aq3dGeo\('orb'\), aq3dMat\(f\.rainbow \? 0xffffff :/.test(AQ) && /const src = aq3dMesh\('orb', 0xff3018, 0\.0, 2\.2, 5\);/.test(AQ));
  ok('material.rotation 폐지 → mesh.rotation.z (후광·황금 오라)', AQ.indexOf('_HS.material.rotation') < 0 && AQ.indexOf('ent.goldAura.material.rotation') < 0 && /_HS\.rotation\.z = Math\.sin\(t \* 0\.8\) \* 0\.16;/.test(AQ) && /ent\.goldAura\.rotation\.z = t \* 1\.5;/.test(AQ));
  ok('빌보드 전용 텍스처 생성 폐지(A3.auraTex) · A3.bubbleIM 세션 초기화', AQ.indexOf('A3.auraTex') < 0 && /A3\.bubblePool = \[\]; A3\.bubbleIM = null;/.test(AQ) && /A3\.bubblePool = \[\]; A3\.bubbleIM = null; A3\.occluders/.test(AQ));
}

/* ================================================================ [4] 정적 — 야생(wild-v93) */
section('[4] 정적 — 야생(petland-wild-v93.js) 2D Sprite/Sakuga 잔여 0');
{
  ok('new THREE.Sprite / SpriteMaterial 0', !/new\s+(?:window\.)?THREE\.Sprite\(/.test(WILD) && WILD.indexOf('SpriteMaterial') < 0);
  ok('D.Sakuga.play / D.Sakuga.hit 0', WILD.indexOf('D.Sakuga.play(') < 0 && WILD.indexOf('D.Sakuga.hit(') < 0);
  ok('3D 헬퍼 — wild3dGeo/wild3dMat/wild3dGlow · wildSak3D', /const _WILD3D_GEO = \{\}, _WILD3D_MAT = \{\};/.test(WILD) && /function wild3dGeo\(kind\)\{/.test(WILD) && /function wild3dMat\(color, opacity, own\)\{/.test(WILD) && /function wild3dGlow\(color, opacity, size, opt\)\{/.test(WILD) && /function wildSak3D\(effect, o\)\{/.test(WILD) && /LP\.sparks\(/.test(WILD) && /V\.shockwave\(Fd\.scene, x, z/.test(WILD));
  ok('해골 성채 포탈 글로우 → 3D 다면체(공유 재질) · WILD.portalGlow', /const portalGlow = wild3dGlow\(0xff5e4d, 0\.16, 8\.4, \{ x: 0, y: 11\.4, z: GZ \+ 0\.9 \}\); sc\.add\(portalGlow\); WILD\.portalGlow = portalGlow;/.test(WILD));
  ok('등롱 2 · 얼음 결정 7 · 채집 수정 3 · 서리 수호자 오라 · 황금 슬라임 오라 · 마법 화살 → 3D', /const lamp = wild3dGlow\(0xff6a5a, 0\.18, 2\.85, \{ x: sx \* 6\.4, y: 18\.4, z: GZ \+ 1\.7 \}\); sc\.add\(lamp\);/.test(WILD) && /const gl = wild3dGlow\(0x6fc8ff, 0\.14, 0\.5 \* k, \{ x: x, y: 1\.25 \* k, z: z \}\); sc\.add\(gl\);/.test(WILD) && /glow = wild3dGlow\(0x7fe0ff, 0\.16, 0\.8, \{ x: 0, y: 0\.9, z: 0, own: true \}\); grp\.add\(glow\);/.test(WILD) && /glow = wild3dGlow\(0x5fd0ff, 0\.16, 3\.4, \{ x: 0, y: 2\.5, z: 0, own: true \}\); g\.add\(glow\);/.test(WILD) && /const glow = wild3dGlow\(0xffd45e, 0\.16, 2\.1, \{ x: 0, y: 1\.5, z: 0, own: true \}\); g\.add\(glow\);/.test(WILD) && /const glow = wild3dGlow\(0xc58bff, 0\.2, 0\.45, \{ own: true \}\); glow\.position\.z = 0\.2; g\.add\(glow\);/.test(WILD));
  ok('Sakuga ko_finisher 2곳 → wildSak3D(3D 충격파+파편)', (WILD.match(/wildSak3D\('ko_finisher'/g) || []).length === 2 && WILD.indexOf('W.svSak(') < 0);
}

/* ================================================================ [5] 런타임 — 3D 헬퍼 단위 */
section('[5] 런타임 — 3D 헬퍼 단위 (실제 THREE r149)');
{
  /* --- 5-A) arcade 러시 헬퍼 --- */
  const hStart = ARC.indexOf('function arcadeLpBurst(scene, x, y, z, color, k){');
  const hEnd = ARC.indexOf('/* v163(44263): 과화력 억제');
  const helperSrc = ARC.slice(hStart, hEnd);
  const lpCalls = { attach: 0, sparks: 0, smoke: 0, ribbons: 0, lastCount: 0 };
  const fakeLP = {
    attach() { lpCalls.attach++; return this; },
    sparks(p, o) { lpCalls.sparks++; lpCalls.lastCount = o && o.count; return (o && o.count) || 1; },
    smoke(p, o) { lpCalls.smoke++; return (o && o.count) || 1; },
    slashRibbon(p, d, o) { lpCalls.ribbons++; return {}; }
  };
  const sb = { THREE: THREE, window: { LowPolyVFX: fakeLP }, D: { V144VFX: {}, LowPolyVFX: fakeLP }, W: { quality: 'high' }, Math: Math, console: console, isFinite: isFinite };
  sb.window.window = sb.window;
  vm.runInNewContext(helperSrc, sb, { filename: 'arcade-rush-3d-helpers.js' });
  ok('헬퍼 추출 성공(rush3dGlow/rushMakeFx3D/rushSak3D)', typeof sb.rush3dGlow === 'function' && typeof sb.rushMakeFx3D === 'function' && typeof sb.rushSak3D === 'function' && helperSrc.length > 2000, helperSrc.length);
  const g1 = sb.rush3dGlow(0xff0000, 0.5, 2, {}), g2 = sb.rush3dGlow(0xff0000, 0.5, 3, {}), g3 = sb.rush3dGlow(0xff0000, 0.5, 2, { own: true });
  ok('rush3dGlow = THREE.Mesh (Sprite 아님)', g1.isMesh === true && !g1.isSprite && g1 instanceof THREE.Mesh);
  ok('공유 지오메트리(orb) · 같은 색|투명도 재질 캐시 공유 · own 만 별도 재질', g1.geometry === g2.geometry && g1.geometry.type === 'IcosahedronGeometry' && g1.material === g2.material && g3.material !== g1.material && g3.geometry === g1.geometry && g3.material !== undefined);
  ok('재질 속성 — 투명·NormalBlending(v166 화이트아웃 제거)·depthWrite false·toneMapped false', g1.material.transparent === true && g1.material.blending === THREE.NormalBlending && g1.material.depthWrite === false && g1.material.toneMapped === false && sb.rush3dSharedGeo(g1.geometry) === true && sb.rush3dSharedMat(g1.material) === true && sb.rush3dSharedMat(g3.material) === false);
  const st = sb.rush3dStar(0xffe066, 0.9, 1, {}), fl = sb.rush3dFlame(0xffb060, 0.9, 1.5, {});
  ok('rush3dStar = OctahedronGeometry · rush3dFlame = ConeGeometry(3D)', st.geometry.type === 'OctahedronGeometry' && fl.geometry.type === 'ConeGeometry' && st.isMesh && fl.isMesh && st.geometry === sb.rush3dGeo('star') && fl.geometry === sb.rush3dGeo('flame'));
  const ic = sb.rush3dIcon(null, 1.78, { y: 1, renderOrder: 10 });
  ok('rush3dIcon = 캔버스 텍스처 PlaneGeometry 판(Mesh · DoubleSide · renderOrder)', ic.isMesh === true && !ic.isSprite && ic.geometry.type === 'PlaneGeometry' && Math.abs(ic.geometry.parameters.width - 1.78) < 1e-9 && ic.material.side === THREE.DoubleSide && ic.material.transparent === true && ic.material.depthWrite === false && ic.renderOrder === 10);
  const R = { scene: {}, _lpFrameN: 0 };
  const fx = sb.rushMakeFx3D(R, null);
  ok('퍼사드 계약 — isFx3D · burst/lure/ring/update', fx.isFx3D === true && typeof fx.burst === 'function' && typeof fx.lure === 'function' && typeof fx.ring === 'function' && typeof fx.update === 'function');
  for (let i = 0; i < 20; i++) fx.burst(0, 1, 0, { color: 0xff0000, count: 5 });
  ok('고사양 프레임 예산 5회 — burst 20회 → LowPolyVFX 5회', lpCalls.sparks === 5 && sb.rushLp3D(R, 0, 1, 0, 0xff0000, 3, false) === 0, lpCalls.sparks);
  fx.burst(0, 1, 0, { color: 0xff0000, count: 5, force: true });
  ok('force(보스/정예)는 예산 무시', lpCalls.sparks === 6, lpCalls.sparks);
  fx.update(0.016); lpCalls.sparks = 0; sb.W.quality = 'low';
  for (let i = 0; i < 20; i++) fx.burst(0, 1, 0, { color: 0xff0000, count: 10 });
  ok('저사양 프레임 예산 3회 · 생성 수 50% 캡', lpCalls.sparks === 3 && lpCalls.lastCount <= 5 && lpCalls.lastCount >= 1, [lpCalls.sparks, lpCalls.lastCount]);
  sb.W.quality = 'high'; fx.update(0.016); lpCalls.sparks = 0;
  fx.lure(0, 1, 0, 1, 1, 1, { color: 0x7fd8ff });
  ok('lure → LowPolyVFX 파편', lpCalls.sparks === 1, lpCalls.sparks);
  lpCalls.sparks = 0; lpCalls.ribbons = 0;
  sb.rushSak3D(R, 'slash_spin', { x: 1, y: 1.5, z: 0.4, color: 0xff7a2a, size: 5.2 });
  ok('rushSak3D(slash_spin) → 3D 초승달 리본 + 파편 (Sakuga 2D 0)', lpCalls.ribbons === 1 && lpCalls.sparks >= 1, [lpCalls.ribbons, lpCalls.sparks]);

  /* --- 5-B) aqua 헬퍼 --- */
  const aStart = AQ.indexOf('const _AQ3D_GEO = {};'), aEnd = AQ.indexOf('/* 깊은 물빛 가장자리 비네트');
  const aSrc = AQ.slice(aStart, aEnd);
  const asb = { THREE: THREE, Math: Math };
  vm.runInNewContext(aSrc, asb, { filename: 'aqua-3d-helpers.js' });
  const o1 = asb.aq3dGeo('orb'), o2 = asb.aq3dGeo('orb'), s1 = asb.aq3dGeo('star'), sh1 = asb.aq3dGeo('shard');
  ok('aq3dGeo — orb=Icosahedron · star/shard=Octahedron · 캐시 공유', o1 instanceof THREE.IcosahedronGeometry && o1 === o2 && s1 instanceof THREE.OctahedronGeometry && sh1 instanceof THREE.OctahedronGeometry && sh1 === asb.aq3dGeo('shard'));
  const am = asb.aq3dMat(0x7FF6FF, 0.5), amesh = asb.aq3dMesh('orb', 0xffe2a0, 0.75, 2.5, 5);
  ok('aq3dMat — 투명·NormalBlending(v166 화이트아웃 제거)·depthWrite false · aq3dMesh = Mesh(공유 지오)', am.transparent === true && am.blending === THREE.NormalBlending && am.depthWrite === false && am.opacity === 0.5 && amesh instanceof THREE.Mesh && !amesh.isSprite && amesh.geometry === o1 && amesh.scale.x === 2.5 && amesh.renderOrder === 5);
  asb.aq3dDisposeGeos();
  const o3 = asb.aq3dGeo('orb');
  ok('aq3dDisposeGeos — 세션 종료 시 공유 지오 정리 후 재생성', o3 !== o1 && o3 instanceof THREE.IcosahedronGeometry);

  /* --- 5-C) wild 헬퍼 --- */
  const wStart = WILD.indexOf('const _WILD3D_GEO = {}, _WILD3D_MAT = {};'), wEnd = WILD.indexOf('\n/* v121: 몬스터 몹 팩토리');
  const wSrc = WILD.slice(wStart, wEnd);
  const wlp = { attach: 0, sparks: 0, smoke: 0, shock: 0 };
  const wsb = {
    THREE: THREE, Math: Math, console: console, isFinite: isFinite,
    W: { field: { scene: {} }, field2: null },
    D: { V144VFX: { shockwave(sc, x, z, o) { wlp.shock++; return {}; } } },
    window: { LowPolyVFX: { attach() { wlp.attach++; return this; }, sparks(p, o) { wlp.sparks++; return o.count; }, smoke(p, o) { wlp.smoke++; return o.count; } } }
  };
  wsb.window.window = wsb.window;
  vm.runInNewContext(wSrc, wsb, { filename: 'wild-3d-helpers.js' });
  const wg1 = wsb.wild3dGlow(0xff5e4d, 0.16, 8.4, { x: 0, y: 11.4, z: -84 }), wg2 = wsb.wild3dGlow(0xff5e4d, 0.16, 3, {}), wg3 = wsb.wild3dGlow(0x7fe0ff, 0.16, 2.4, { own: true });
  ok('wild3dGlow = Mesh(공유 지오·같은 색|투명도 재질 캐시 · own 별도)', wg1 instanceof THREE.Mesh && !wg1.isSprite && wg1.geometry === wg2.geometry && wg1.material === wg2.material && wg3.material !== wg1.material && wg3.geometry === wg1.geometry && wg1.scale.x === 8.4 && wg1.position.y === 11.4);
  ok('wild3dMat 속성 — 투명·NormalBlending(v166 화이트아웃 제거)·depthWrite false', wg1.material.transparent === true && wg1.material.blending === THREE.NormalBlending && wg1.material.depthWrite === false);
  const wret = wsb.wildSak3D('ko_finisher', { x: 3, y: 2.4, z: -5, color: 0xffd45e, size: 11 });
  ok('wildSak3D(ko_finisher) → 3D 충격파 + LowPolyVFX 파편/연기', wret === 1 && wlp.shock === 1 && wlp.attach === 1 && wlp.sparks === 1 && wlp.smoke === 1, wlp);
}

/* ================================================================ [6] 런타임 — 팡팡 러시! 실제 씬 */
section('[6] 런타임 — 팡팡 러시! 실제 씬 Sprite 0장 · Sakuga 2D 0회');
{
  function makeEnv(seed) {
    const dom = new JSDOM('<!doctype html><html><head></head><body>' +
      '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
      '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
      '<div id="arcadeHubModal"><div id="arcadeBody"></div></div><div id="arcadePause"></div></body></html>',
      { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
    const win = dom.window;
    win.HTMLCanvasElement.prototype.getContext = function (type) {
      if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
      if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
      try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
    };
    win.eval(fs.readFileSync(P('lib/three.min.js'), 'utf8'));
    const T3 = win.THREE;
    win.eval(fs.readFileSync(P('js/petland-data.js'), 'utf8'));
    const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
    const W = D.W; W.quality = 'high'; W.dprCap = 2;
    W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
    W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
    W.monMeta = (src) => ({ ko: src });
    const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
    W.monClone = () => {
      const g = new T3.Group(); const mesh = new T3.Mesh(new T3.BoxGeometry(0.5, 0.5, 0.5), new T3.MeshLambertMaterial({ color: 0xaa3322 })); g.add(mesh);
      return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } };
    };
    W.makeClassHero = () => ({ group: new T3.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
    W.makePet = () => ({ group: new T3.Group(), play() {}, update() {}, setState() {}, cur: null });
    W.cloneGltf = () => null;
    W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
    W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
    const sak = { plays: 0, hits: 0 };
    D.Sakuga = { play() { sak.plays++; }, stopAll() {}, hit() { sak.hits++; }, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
    D.V96 = { mountCanvas() {}, banner() {}, confetti() {}, sfx() {}, haptic() {}, end() { return {}; }, api: {} };
    D.FX = { boom() {} }; D.UI.floatTextWorld = () => {};
    win.eval(fs.readFileSync(P('js/petland-arcade.js'), 'utf8'));
    D.HERO_CLASSES = D.HERO_CLASSES || {};
    Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
    win.eval(fs.readFileSync(P('js/petland-arcade-ui.js'), 'utf8'));
    W.onArcadeEnd = function () {};
    win.eval(fs.readFileSync(P('js/petland-v163-chest-rush-themes.js'), 'utf8'));
    win.eval(fs.readFileSync(P('js/petland-v152-lastwar.js'), 'utf8'));
    win.Math.random = mulberry32(seed || 1);
    let _vnow = 1000;
    try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
    return { win, D, W, sak, T3, DBG: W.arcadeDebug, advance(ms) { _vnow += ms; } };
  }
  function countSprites(root) {
    let s = 0, m = 0, tagged = 0, inst = 0;
    try { root.traverse(o => { if (o.isSprite) s++; if (o.isMesh) m++; if (o.isInstancedMesh) inst++; if (o.userData && o.userData.rush3d) tagged++; }); } catch (e) {}
    return { sprites: s, meshes: m, tagged: tagged, inst: inst };
  }
  const env = makeEnv(7);
  env.D.game.coins = 0; env.D.game.treats = 0;
  env.W.arcadeStart('rush', 1, {});
  const R = env.W.arcade.rush;
  ok('러시 시작 — R.scene · R.fx 퍼사드(isFx3D)', !!R && !!R.scene && !!R.fx && R.fx.isFx3D === true);
  const c0 = countSprites(R.scene);
  ok('러시 초기 씬 — THREE.Sprite 0장 · 3D 메시 다수 · rush3d 태그 메시 존재', c0.sprites === 0 && c0.meshes > 60 && c0.tagged > 0, c0);
  ok('정적 배치 3D 확인 — 지평선 구름 10(전부 Mesh) · 무기 오라 Mesh · 별 풀 3 Mesh · 머즐 24 별 Mesh · 마력탄 풀 발광 Mesh', R.softClouds.length === 10 && R.softClouds.every(o => o.isMesh && !o.isSprite) && R.weaponAura && R.weaponAura.isMesh && R.starPool.length === 3 && R.starPool.every(s => s.sp.isMesh) && R.muzzlePool.length === 24 && R.muzzlePool.every(m => m.sp.isMesh) && R.shotPool.length > 0 && R.shotPool[0].grp.children.some(o => o.isMesh && o.userData && o.userData.rush3d === 'glow'));
  env.DBG.rushGod(true); R.god = true;
  let maxGates = 0, maxHaz = 0, maxSprite = 0, sawDrawer = false;
  for (let step = 0; step < 600; step++) {
    /* 좋은 문(파랑) 쪽으로 이동 — 게이트 통과·진화 연출까지 실제 updateRush 로 실행 */
    let tx = null, bd = 1e9;
    for (const g of (R.gates || [])) { if (g.z == null || g.passed || g.z > 0.4 || !g.panes || !g.panes[0]) continue; const d = Math.abs(g.z); if (d < bd) { bd = d; const a = g.panes[0].obj || {}; const goodA = ['add', 'mul', 'evolve', 'weapon', 'grow'].indexOf(a.kind) >= 0; tx = goodA ? g.x1 : g.x2; } }
    if (tx != null) { R.targetX = tx; R.squadX += (tx - R.squadX) * 0.4; }
    env.DBG.rushStep(1, 0.05, 0);
    if (R.over) break;
    maxGates = Math.max(maxGates, R.gates.length); maxHaz = Math.max(maxHaz, R.hazards.length);
    const cc = countSprites(R.scene);
    if (cc.sprites > maxSprite) maxSprite = cc.sprites;
    if (cc.tagged > 0) sawDrawer = true;
  }
  ok('600스텝(30초) 실제 updateRush — 게이트/장애물 스폰·통과', maxGates >= 1 && maxHaz >= 1 && (R.gatePassN || 0) >= 1, { maxGates, maxHaz, traveled: +R.traveled.toFixed(1), gatesPassed: R.gatePassN || 0, score: R.score });
  ok('전투 중 스프라이트 생성 0장 (동적 게이트·오크통·드럼통·보상 포함)', maxSprite === 0, maxSprite);
  ok('3D 태그 메시 렌더 중 — 게이트/장애물/무기 글로우가 3D Mesh 로 살아 있음', sawDrawer === true);
  ok('Sakuga 2D 재생 0회 — 진화 연출도 3D 리본·파편(rushSak3D)', env.sak.plays === 0 && env.sak.hits === 0, env.sak);
  ok('러시 씬 3D 발광/별/아이콘 태그 메시 유지(게이트·장애물·무기 글로우)', countSprites(R.scene).tagged >= 50 && R.weaponAura.isMesh, countSprites(R.scene).tagged);
  let quitOk = true; try { env.W.arcadeQuit(); } catch (e) { quitOk = false; }
  ok('arcadeQuit — 공유 지오/재질 정리 포함 무예외', quitOk);
}

console.log('\n============================================================');
console.log('  v165 NO2D RUSH·AQUA·WILD TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
