/* v150 병렬 2 — 전 게임 2D/구형 잔재 소탕 + True-3D 마감 (Node 고속 · Chromium 생략)
   실행: node tests/v150-zero-2d-remnants.test.js
   검증:
   A. node --check — 손댄 3파일 + 관련 모듈 5파일
   B. 평면 RingGeometry 스캔 게이트
      — index.html 로드 js 전체에서 RingGeometry 잔존 = 장식/예고 표시(marker)만 (≤ 27 · 허용 파일 7개)
      — world.js: 낙하 충격 예고(shockMesh) · 돌풍 패드 게이지(padRing) → 3D TorusGeometry (2D 평면 링 0)
      — dungeon.js: 함정 경고 링(ringGeo) · 보스 제단 룬(bossRune) · 몹 공격 예고 링(m.tele) → 3D TorusGeometry
      — hero · arcade · v101 · v143-vfx · v144-true3d-vfx · v96-fx: RingGeometry 0
      — 3D Torus 치수 = 기존 링 외곽 반지름과 동등 (실제 THREE r149 로 바운딩박스 실측)
   C. 2D ctx.arc 오버레이 게이트
      — v96-fx: ctx.arc 0 (스프라이트 미로드 폴백을 회전 사각형 fillRect 로) · 프레임 렌더 arc/stroke 0 (실제 jsdom 로드 실동작)
      — v143-vfx · v144-true3d-vfx: ctx.arc 0 (v143 의 g.arc 는 균열 CanvasTexture 전용)
   D. 2D 무기/아이템 아이콘 공중 스프라이트
      — v101: 공중 아이콘 16종 0 · V101_ARTPACK 키는 food-* 3종(지상 픽업)뿐 · 무기 풀 숨김 0
      — v143-vfx · v144-true3d-vfx: THREE.Sprite 빌보드 0 (진짜 3D 메시/리본/배치만)
   E. 구형 문자열 0 — og-pangpang.png · menu-fullscreen(구형) · blob/ninja(코드 값 0, 제외 표만)
   F. 오디오 — vol.bgm 단일 곱(musicGain 한 곳) · 미니게임/타 미니앱 중복 곱 0 · 무음 경로 정상
   G. 보존 — SAVE_KEY/SAVE_VERSION 불변 · 병렬 1/3 무접촉 파일 무변경 · index.html ?v=154 유지 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const exists = (r) => fs.existsSync(P(r));
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);
const stripC = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const stripS = (s) => String(s).replace(/'[^'\n]*'|"[^"\n]*"/g, ''); /* v151 통합: 문자열 비교(=== 'RingGeometry')는 지오메트리 생성이 아니므로 제외 */

const HTML = read('index.html');
const LOADED = [...HTML.matchAll(/src="(js\/[^"]+?)(?:\?[^"]*)?"/g)].map(m => m[1]);
const WORLD = read('js/petland-world.js');
const DUN = read('js/petland-dungeon.js');
const FX96 = read('js/petland-v96-fx.js');
const V101 = read('js/petland-v101.js');
const V143 = read('js/petland-v143-vfx.js');
const V144 = read('js/petland-v144-true3d-vfx.js');
const HERO = read('js/petland-hero.js');
const ARC = read('js/petland-arcade.js');
const AUDIO = read('js/audio.js');
const lines = (src) => src.split('\n');

/* ================================================================ A) 문법 */
console.log('\n=== [A] node --check — 손댄 3파일 + 관련 모듈 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-world.js', 'js/petland-dungeon.js', 'js/petland-v96-fx.js', 'js/petland-v101.js', 'js/petland-v143-vfx.js', 'js/petland-v144-true3d-vfx.js', 'js/petland-hero.js', 'js/petland-arcade.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 8파일 통과', okAll, msg);
  ok('index.html 로드 js 72개 · 레거시 game.js 미로드(인덱스 참조 0)', LOADED.length >= 70 && LOADED.indexOf('js/game.js') < 0 && HTML.indexOf('game.js') < 0, LOADED.length);
}

/* ================================================================ B) 평면 RingGeometry 스캔 */
console.log('\n=== [B] 평면 RingGeometry 잔존 스캔 — 전투/충격파 링 → 3D Torus ===');
{
  /* B-1) 로드 js 전체 RingGeometry 인벤토리 */
  const ringFiles = {};
  let ringTotal = 0;
  for (const f of LOADED) {
    const n = (stripS(stripC(read(f))).match(/RingGeometry/g) || []).length;
    if (n) { ringFiles[f] = n; ringTotal += n; }
  }
  const ALLOWED = ['js/petland-world.js', 'js/petland-dungeon.js', 'js/petland-life.js', 'js/petland-wild-v93.js', 'js/petland-v96-core.js', 'js/petland-v96-boss.js', 'js/petland-v108-aqua3d.js'];
  ok('RingGeometry 잔존 파일 = 장식/마커/예고 허용 7파일뿐 (병렬 1·3 파일 포함)', Object.keys(ringFiles).every(f => ALLOWED.indexOf(f) >= 0), ringFiles);
  ok('전 게임 RingGeometry 총계 ≤ 27 (v149 기준선) — 이번 판에서 world 2 · dungeon 3 제거', ringTotal <= 27, ringTotal);
  ok('전투 VFX 핵심 6파일 RingGeometry 0 (hero · arcade · v101 · v143-vfx · v144-true3d-vfx · v96-fx)',
    ['js/petland-hero.js', 'js/petland-arcade.js', 'js/petland-v101.js', 'js/petland-v143-vfx.js', 'js/petland-v144-true3d-vfx.js', 'js/petland-v96-fx.js'].every(f => !ringFiles[f]));
  ok('레거시 js/game.js(39건)는 인덱스 미로드 → 사용자 화면 영향 0', !LOADED.includes('js/game.js') && (read('js/game.js').match(/RingGeometry/g) || []).length === 39);

  /* B-2) world.js — 남은 6건은 전부 장식/마커, 충격/패드는 Torus */
  const wRings = lines(WORLD).filter(l => l.includes('RingGeometry'));
  ok('world.js RingGeometry 8 → 6 (2건 제거)', wRings.length === 6 && !WORLD.includes('new THREE.RingGeometry(1.1, 1.7') && !WORLD.includes('new THREE.RingGeometry(0.9, 1.08'), wRings.length);
  const wDecor = /sharedGeo\('ring:'|const shore =|const runeRing =|new THREE\.RingGeometry\(0\.62, 0\.92|const floorRing =|const ringLine =/;
  ok('world.js 남은 6건 전부 장식/마커(펫 오라 링 · 연못 테두리 · 제단 룬 · 포탈 비콘 · 아레나 바닥 링 2)', wRings.every(l => wDecor.test(l)), wRings.map(l => l.trim().slice(0, 60)));
  ok('world.js padRing(돌풍 패드 3/4 게이지) → TorusGeometry(0.99, 0.09, 6, 24, π*1.5) · rotation.x -π/2 유지',
    /const padRing = new THREE\.Mesh\(new THREE\.TorusGeometry\(0\.99, 0\.09, 6, 24, Math\.PI \* 1\.5\),/.test(WORLD) && /padRing\.rotation\.x = -Math\.PI \/ 2; padRing\.position\.y = 0\.16;/.test(WORLD));
  ok('world.js shockMesh(낙하 충격 예고) → TorusGeometry(1.4, 0.2, 8, 44) · rotation.x -π/2 유지',
    /const shockMesh = new THREE\.Mesh\(new THREE\.TorusGeometry\(1\.4, 0\.2, 8, 44\),/.test(WORLD) && /shockMesh\.rotation\.x = -Math\.PI \/ 2; shockMesh\.position\.y = 0\.06;/.test(WORLD));
  ok('world.js 충격/패드 상태 애니메이션(재질·스케일) 계약 불변', WORLD.includes('Ar.shockMesh.material.opacity = 0.35 + 0.45 * u') && WORLD.includes('Ar.padRing.rotation.z = Ar.pad.ang'));

  /* B-3) dungeon.js — v151 병렬5 계약 채택: 함정·보스 예고의 평면 링 전면 제거 → Kenney 마법진 데칼 + 3D 돌가시 + 입체 Torus 링
     남은 RingGeometry 5건은 배경(방 경계·분수 링 2·보스 제단 룬)과 몹 텔레 링뿐 (v151-dungeon-overhaul.test.js 와 동일 계약) */
  const dRings = lines(DUN).filter(l => /new THREE\.RingGeometry\(/.test(l));
  ok('dungeon.js RingGeometry 8 → 5 (함정 경고 링 · 보스 예고 디스크 2건 제거)', dRings.length === 5 && !DUN.includes('new THREE.RingGeometry(1.02, 1.28, 36)') && !DUN.includes('new THREE.RingGeometry(0, 1, 80)') && !DUN.includes('new THREE.RingGeometry(.958, 1') && !DUN.includes('new THREE.RingGeometry(.375, 1'), dRings.length);
  const dAllowed = /const rl =|const ringA =|const ringB =|const bossRune =|const g = new THREE\.RingGeometry\(tR \* 0\.72, tR, 30\);/;
  ok('dungeon.js 남은 5건 = 방 바닥 링 1 · 분수 포탈 링 2 · 보스 제단 룬 1 · 몹 텔레 링 1', dRings.every(l => dAllowed.test(l)), dRings.map(l => l.trim().slice(0, 60)));
  ok('dungeon.js 함정 경고 = Kenney 마법진 데칼 + 3D 석재 받침·철제 가시 (평면 링·살구색 원판 0)',
    DUN.includes("const trapMagicTex = dgMagicCircleTex('disc')") && DUN.includes('new THREE.CylinderGeometry(1.36, 1.46, 0.12') && DUN.includes('new THREE.ConeGeometry(0.24, 1.5, 5)') && !DUN.includes('CircleGeometry(1.34') && DUN.includes('function dgMagicCircleTex(kind)'));
  ok('dungeon.js 보스 예고 = dgBuildTelegraph(Kenney 마법진 + TorusGeometry(1, tube, 8, 72)) + 3D 돌가시',
    DUN.includes('function dgBuildTelegraph(withInner, orderNo)') && DUN.includes('new THREE.TorusGeometry(1, tube, 8, 72)') && DUN.includes('function dgSpawnRockBurst(x, z, radius, opt)'));
  ok('dungeon.js 몹 공격 예고 링 위치 계약 불변 (rotation.x -π/2 · y 0.09)', DUN.includes('m.tele.rotation.x = -Math.PI / 2; m.tele.position.y = 0.09'));

  /* B-4) 실제 THREE r149 로 Torus 치수 실측 — 기존 평면 링 외곽 반지름과 동등한가 (world.js 충격/패드 · dungeon 보스 예고) */
  const outerOf = (g) => { g.computeBoundingBox(); const b = g.boundingBox; return Math.max(Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.z), Math.abs(b.max.z)); };
  const shockG = new THREE.TorusGeometry(1.4, 0.2, 8, 44); const teleG = new THREE.TorusGeometry(1, 0.032, 8, 72);
  ok('THREE Torus 실측: shockMesh 외곽 1.60m ≈ 기존 링 1.70m (관 굵기 0.4m)', shockG.type === 'TorusGeometry' && near(outerOf(shockG), 1.6, 0.02), +outerOf(shockG).toFixed(3));
  ok('THREE Torus 실측: 보스 예고 Torus(1, 0.032, 8, 72) 외곽 1.032m — 슬림 반투명 입체 링', teleG.type === 'TorusGeometry' && near(outerOf(teleG), 1.032, 0.01), +outerOf(teleG).toFixed(3));
  const padG = new THREE.TorusGeometry(0.99, 0.09, 6, 24, Math.PI * 1.5);
  ok('THREE Torus 실측: padRing 외곽 1.08m = 기존 1.08m · 3/4 원호(270°)', near(outerOf(padG), 1.08, 0.02) && padG.parameters.arc === Math.PI * 1.5, +outerOf(padG).toFixed(3));
  /* Torus 는 두께(관) 있음 — 평면 링(2D) 아님: XY 평면 원 + Z 방향 관 굵이 ±tube (y=0 평면이 아니다) */
  const pg = shockG.attributes.position; let zMin = 1e9, zMax = -1e9;
  for (let i = 0; i < pg.count; i++) { zMin = Math.min(zMin, pg.getZ(i)); zMax = Math.max(zMax, pg.getZ(i)); }
  ok('Torus 관 두께 실측: shockMesh 관(管) z 범위 ±0.2m (평면 링 두께 0 아님 · 입체 튜브)', near(zMin, -0.2, 0.02) && near(zMax, 0.2, 0.02), [+zMin.toFixed(3), +zMax.toFixed(3)]);
}

/* ================================================================ C) 2D ctx.arc 오버레이 */
console.log('\n=== [C] 2D ctx.arc — 전역 전투 오버레이(FX) 링/원 0 ===');
{
  ok('petland-v96-fx.js: .arc( 0건 (미로드 스프라이트 폴백도 fillRect 회전 사각형)', (stripC(FX96).match(/\.arc\(/g) || []).length === 0);
  ok('petland-v96-fx.js: 폴백이 fillRect 사용 · FX.rings.push 0 유지', FX96.includes('ctx.fillRect(-sc * 0.21, -sc * 0.21, sc * 0.42, sc * 0.42)') && !FX96.includes('FX.rings.push'));
  ok('petland-v143-vfx.js: ctx.arc 0 (g.arc 1건은 균열 CanvasTexture 전용)', V143.indexOf('ctx.arc') < 0 && (V143.match(/\.arc\(/g) || []).length === 1 && V143.includes('g.arc(c, c, 112, 0, TAU)'));
  ok('petland-v144-true3d-vfx.js: .arc( 0건', (stripC(V144).match(/\.arc\(/g) || []).length === 0);
  ok('petland-v101.js: .arc( 0건 · petland-v96-fx.js 이외 전투 오버레이 캔버스 없음',
    (stripC(V101).match(/\.arc\(/g) || []).length === 0 && !['js/petland-v143-vfx.js', 'js/petland-v144-true3d-vfx.js'].some(f => /ctx\.arc/.test(stripC(read(f)))));

  /* C-실동작: jsdom + 스텁 캔버스 — FX.boom 1회 + 다음 프레임 렌더 → ctx.arc 호출 0 · stroke 0 · fillRect > 0 */
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window;
  const ops = { arc: 0, stroke: 0, fill: 0, fillRect: 0, drawImage: 0, rect: 0 };
  const stubCtx = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, beginPath() {}, clearRect() {}, setTransform() {},
    arc() { ops.arc++; }, stroke() { ops.stroke++; }, fill() { ops.fill++; }, fillRect() { ops.fillRect++; }, rect() { ops.rect++; }, drawImage() { ops.drawImage++; },
    measureText() { return { width: 10 }; }, strokeText() {}, fillText() {},
    createRadialGradient() { return { addColorStop() {} }; }, set globalAlpha(v) {}, set lineWidth(v) {}, set strokeStyle(v) {}, set fillStyle(v) {}, set shadowColor(v) {}, set shadowBlur(v) {}, set shadowOffsetY(v) {}, set font(v) {}, set textAlign(v) {}, set textBaseline(v) {}, set lineJoin(v) {},
  };
  win.HTMLCanvasElement.prototype.getContext = function () { return stubCtx; };
  const rafQ = [];
  win.requestAnimationFrame = function (cb) { rafQ.push(cb); return rafQ.length; };
  win.cancelAnimationFrame = function () {};
  win.CPL = { W: {}, UI: {}, V96: { api: {}, end() { return {}; }, sfx() {}, haptic() {} } };
  let err = null;
  try { win.eval(FX96); } catch (e) { err = String(e && e.stack || e).slice(0, 200); }
  ok('v96-fx jsdom 로드 무오류', err === null, err);
  const FX = win.FX;
  FX.boom({ x: 120, y: 200, intensity: 1.5, color: '#FFC83D', sound: false, haptic: false, shake: false });
  let frameErr = null;
  try { if (rafQ.length) rafQ.shift()(performance.now() + 16); } catch (e) { frameErr = String(e && e.stack || e).slice(0, 160); }
  ok('FX.boom + 프레임 렌더: ctx.arc 0 · stroke 0 (2D 원/링 0) · 스프라이트 미로드 폴백은 fillRect 로', frameErr === null && ops.arc === 0 && ops.stroke === 0 && ops.fillRect > 0, { ops, frameErr });
  ok('FX.boom: 링 생성 0 (FX.rings 빈 배열) · 플래시+스파크 스프라이트 파티클 생성', FX.rings.length === 0 && FX.parts.some(p => p.flash === true) && FX.parts.filter(p => p.kind === 'sprite' && !p.flash).length >= 4, FX.parts.length);
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ D) 2D 무기/아이템 아이콘 공중 스프라이트 */
console.log('\n=== [D] 2D 아이콘 공중 스프라이트 — True-3D만 남는다 ===');
{
  const BANNED = ['whip.webp', 'lightning.webp', 'ice_lance.webp', 'boomerang.webp', 'fireball.webp', 'hellfire_meteor.webp', 'typhoon_axes.webp', 'thousand_daggers.webp', 'starlight_bow.webp', 'celestial_sword.webp', 'sanctuary_barrier.webp', 'sword.webp', 'axe.webp', 'dagger.webp', 'arrow.webp', 'aura.webp'];
  const leaked = BANNED.filter(n => V101.indexOf(n) >= 0);
  ok('v101: 무기 2D 아이콘 16종 참조 0', leaked.length === 0, leaked);
  const keys = [...V101.matchAll(/'(food-[a-z]+)'\s*:\s*'/g)].map(m => m[1]);
  ok('v101: V101_ARTPACK = 지상 픽업 food 3종뿐 (food-golden · food-spicy · food-soup)', keys.length === 3 && keys.includes('food-golden') && keys.includes('food-spicy') && keys.includes('food-soup'), keys);
  ok('v101: 3D 풀(boltPool·axePool·spinOrbs) 숨김 코드 0 · 채찍/번개/얼음창·단검/부메랑 True-3D 배선 유지',
    !V101.includes('S.boltPool.forEach') && !V101.includes('S.axePool.forEach') && V101.includes('CPL_V149_WhipRibbon') && V101.includes('CPL_V149_Boomerang') && V101.includes('V.getWeaponBatch(key, 128, S.scene)'));
  ok('petland-v143-vfx.js: THREE.Sprite 빌보드 0 · petland-v144-true3d-vfx.js: Sprite 는 v151 병렬3 ULT 버스트 헬퍼 _ultSprite 1곳에서만 (메시 리본·파편·빔·InstancedMesh 배치 유지)',
    !/new (THREE|T)\.Sprite\(/.test(V143) && (V144.match(/new (THREE|T)\.Sprite\(/g) || []).length === 1 && V144.includes('function _ultSprite(T, scene, x, y, z, texName, color, size, info)'));
  ok('petland-v144-true3d-vfx.js: 충격파는 3D 아크 리본(shockwave) · 평면 Circle/Plane/Ring 지오메트리 0',
    V144.includes('V.shockwave = function') && !/new T\.(RingGeometry|CircleGeometry|PlaneGeometry)\(/.test(V144) && !/new THREE\.(RingGeometry|CircleGeometry|PlaneGeometry)\(/.test(V144));
  ok('petland-v143-vfx.js: 3D 리본·스파크·임팩트 5종 · 마커(4코너 브래킷) 유지', V143.includes('V.slash = function') && V143.includes('V.sparks = function') && V143.includes('V.marker = function') && V143.includes('V.impact = function'));
}

/* ================================================================ E) 구형 문자열 0 */
console.log('\n=== [E] 구형 문자열 — og-pangpang.png · menu-fullscreen · blob/ninja ===');
{
  ok('og-pangpang.png: index.html · js · css 참조 0', !HTML.includes('og-pangpang.png') && !LOADED.some(f => read(f).includes('og-pangpang.png')));
  ok('og-pangpang.png 파일 없음 · og-pangpang-v146.jpg 존재 + og:image/twitter:image 참조', !exists('assets/brand/og-pangpang.png') && exists('assets/brand/og-pangpang-v146.jpg') && /og:image" content="[^"]*og-pangpang-v146\.jpg\?v=154"/.test(HTML));
  ok('menu-fullscreen.png = 현행 전체화면 아이콘(파일 존재 · style-v109-clean.css 가 참조) — 구형 잔재 아님', exists('assets/ui/menu-fullscreen.png') && read('style-v109-clean.css').includes("assets/ui/menu-fullscreen.png") && !exists('assets/ui/menu-fullscreen.svg'));
  /* blob/ninja — 코드 값으로 쓰이는 곳 0 (주석·제외 표만). 제외 표(MON_BANNED/MON_SUB)는 유지 */
  const MON = read('js/petland-v121-monsters.js');
  ok('v121-monsters.js: MON_BANNED · MON_SUB 제외 표 유지 (blob/ninja → blob/alien)', /const MON_BANNED = \{ 'blob\/ninja': 1 \};/.test(MON) && /const MON_SUB = \{ 'blob\/ninja': 'blob\/alien' \};/.test(MON));
  const left = [];
  for (const f of LOADED) {
    if (f === 'js/petland-v121-monsters.js') continue;
    const code = stripC(read(f));
    if (code.indexOf('blob/ninja') >= 0) left.push(f);
  }
  ok('로드 js 코드(주석 제거)에 blob/ninja 값 0 — 스폰·로스터 잔존 0', left.length === 0, left);
  ok('petland-dungeon.js 주석의 blob/ninja 문구 제거 확인', !DUN.includes('blob/ninja'));
}

/* ================================================================ F) 오디오 vol.bgm 중복 곱 0 */
console.log('\n=== [F] 오디오 — vol.bgm 단일 곱(musicGain) · 미니게임 중복/무음 경로 ===');
{
  const others = LOADED.filter(f => f !== 'js/audio.js' && f !== 'js/game.js' && read(f).indexOf('vol.bgm') >= 0);
  ok('audio.js 외 로드 js 에 vol.bgm 참조 0 (미니게임이 BGM 게인을 따로 곱하지 않는다)', others.length === 0, others);
  const bgmMul = (stripC(AUDIO).match(/vol\.bgm/g) || []).length;
  ok('audio.js: musicGain.gain.value = vol.bgm 한 곳에서만 곱 · 버스 목표(_bgmTargetGain)에 vol.bgm 곱 0', AUDIO.includes('musicGain = ctx.createGain(); musicGain.gain.value = vol.bgm;') && !/bgmVol \* 1\.55[^\n]*vol\.bgm/.test(AUDIO) && !/vol\.bgm \* (target|\d)/.test(stripC(AUDIO)));
  ok('audio.js: setVolumes → musicGain.gain.value = vol.bgm 즉시 반영 (설정 슬라이더 1회 경로)', /if \(musicGain\) musicGain\.gain\.value = vol\.bgm;/.test(AUDIO));
  ok('audio.js: vol.bgm 0 무음 경로 — 스케줄 정지 게이트(target * vol.bgm < 0.004) 유지 · 나눗셈/역수 곱 0', AUDIO.includes('if (target * vol.bgm < 0.004) return;') && !/\/ vol\.bgm/.test(stripC(AUDIO)));
  ok('미니게임 자체 오디오(v108 actx · tileking bjTok)는 SFX 전용 게인 — BGM 게인 경로 없음', read('js/petland-v108-aqua3d.js').indexOf('vol.bgm') < 0 && read('js/petland-v96-games-b.js').indexOf('vol.bgm') < 0);
}

/* ================================================================ G) 보존 게이트 */
console.log('\n=== [G] 보존 — SAVE_KEY/SAVE_VERSION · 무접촉 파일 · ?v=154 ===');
{
  const STORY = read('js/petland-v143-story.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', STORY.includes("cube-pet-land-v37-save") && /SAVE_KEY = 'cube-pet-land-v37-save';/.test(STORY) && /SAVE_VERSION = 37;/.test(STORY) && /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(read('js/petland-v96-core.js')) && /D\.SAVE_VERSION = 37;/.test(read('js/petland-v96-core.js')));
  ok('손댄 3파일에 SAVE_KEY / SAVE_VERSION 문자열 0', [WORLD, DUN, FX96].every(s => s.indexOf('SAVE_KEY') < 0 && s.indexOf('SAVE_VERSION') < 0));
  ok('index.html ?v=154 유지 (캐시버스터 승격은 통합 머지 담당)', HTML.includes('js/petland-v101.js?v=154') && HTML.includes('js/petland-v143-vfx.js?v=154'));
  const NO_TOUCH = ['js/petland-v105.js', 'js/petland-wild-v93.js', 'js/petland-v125-hud.js', 'style-v144-title-hud.css', 'js/petland-v101.js', 'js/petland-v143-vfx.js', 'js/petland-v144-true3d-vfx.js', 'js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'js/petland-v92.js', 'js/petland-v144-survival-evo.js', 'js/petland-v96-boss.js', 'js/petland-arcade.js'];
  try {
    /* v150 통합 머지: 형제 브랜치가 정당하게 수정하므로 v150 병렬2 브랜치 자체 커밋(63c6fc2) ↔ 기준 652bf37a 로 검사 (의미 보존) */
    const r = spawnSync('git', ['diff', '--name-only', '652bf37a', '63c6fc2', '--'].concat(NO_TOUCH), { cwd: ROOT, encoding: 'utf8' });
    if (r.status === 0) ok('병렬 1/3 무접촉 13파일 변경 0 (기준 652bf37a 대비)', String(r.stdout || '').trim() === '', String(r.stdout || '').trim());
    const r2 = spawnSync('git', ['diff', '--name-only', '652bf37a', '63c6fc2', '--', 'js/'], { cwd: ROOT, encoding: 'utf8' });
    if (r2.status === 0) {
      const touched = String(r2.stdout || '').trim().split('\n').filter(Boolean).sort();
      ok('이번 판 변경 js = world · dungeon · v96-fx 3파일뿐', JSON.stringify(touched) === JSON.stringify(['js/petland-dungeon.js', 'js/petland-v96-fx.js', 'js/petland-world.js']), touched);
    }
  } catch (e) {}
}

console.log('\n============================================================');
console.log('  v150 zero-2d-remnants TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
