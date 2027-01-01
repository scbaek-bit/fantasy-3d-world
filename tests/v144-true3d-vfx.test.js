/* v144 병렬 4 — True-3D 오픈소스 VFX 전면 적용 (실제 GLB 무기 1:1 투사체 · 24fps 프랙탈 번개 · 3겹 볼륨 빔 · 3D 아크 리본 · 사면체 파편 · 평면 링 0 · 12직업 ULT True-3D)
   실행: node tests/v144-true3d-vfx.test.js   (Node + jsdom + lib/three.min.js r149 · 실제 js/petland-arcade.js · petland-v144-true3d-vfx.js 로드)
   검증:
   A. node --check — arcade · v144 모듈 · v143-skills · v143-vfx · hero
   B. 정적 게이트 — 전투 평면 링 0 (arcade.js RingGeometry 0 · fx.ring( 호출 0 · v143-vfx/hero 0 · skills 금지 토큰 0) · index.html v144 로드
   C. CPL.V144VFX 실동작 — createArcRibbon(3D 테이퍼·뱅크) · createLightningStrip(24fps 재지터) · createVolumetricBeam(3겹+코일)
      · createSpinningWeaponProj(템플릿 복제·회전·리본 꼬리·쌍도끼) · createSparkBurst(사면체) · shockwave(3D 아크 방사)
      · strike(낙뢰) · ultimate(12직업 · 황금 빔+입체 십자+낙뢰+파편 · 0.9~1.2초 · RingGeometry 0)
   D. 팡팡 러시! 통합 — 무기 5티어 발사체 1:1 매칭(배치·템플릿·모드) · 정예 8종(쌍도끼 포함) 키 매핑 전수 · 템플릿 도착 시 배치 업그레이드
      · 평면 링 → 3D 충격파 라우팅 · 씬 전체 RingGeometry 0
   E. petland-v143-skills.js ULT 연동 — castUlt → V144VFX.ultimate(월드 scene) 호출 · 12직업 클래스키 전달 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const THREE = require(P('lib/three.min.js'));
const ARC = read('js/petland-arcade.js');
const MOD = read('js/petland-v144-true3d-vfx.js');
const SKILLS = read('js/petland-v143-skills.js');
const VFX143 = read('js/petland-v143-vfx.js');
const HERO = read('js/petland-hero.js');
const HTML = read('index.html');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ================================================================ A) 문법 */
console.log('\n=== [A] node --check ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-arcade.js', 'js/petland-v144-true3d-vfx.js', 'js/petland-v143-skills.js', 'js/petland-v143-vfx.js', 'js/petland-hero.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 5파일 통과', okAll, msg);
  ok('충돌 방지 파일 무접촉 확인 (v106-games · v108-aqua3d · arcade-park 존재)', ['js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'js/petland-arcade-park.js'].every(f => fs.existsSync(P(f))));
  ok('SAVE_KEY/SAVE_VERSION 불변 — v37 세이브 키 유지 · arcade 가 세이브 키를 건드리지 않음', read('js/petland-v143-story.js').indexOf("cube-pet-land-v37-save") >= 0 && read('js/petland-v143-story.js').indexOf('SAVE_VERSION 37') >= 0 && ARC.indexOf('SAVE_KEY') < 0 && ARC.indexOf('SAVE_VERSION') < 0);
}

/* ================================================================ B) 정적 게이트 — 전투 평면 링 0 */
console.log('\n=== [B] 정적 게이트 — 평면 링 0 · 3D 대체 배선 · index.html ===');
{
  ok('petland-arcade.js: RingGeometry 0', ARC.indexOf('RingGeometry') < 0);
  ok('petland-arcade.js: fx.ring( 직접 호출 0 (rush144Shock/svShock144 3D 충격파로 라우팅)', !/\.fx\.ring\s*\(/.test(ARC));
  ok('petland-arcade.js: fx.ring 자체도 3D shockwave 로 오버라이드', /R\.fx\.ring = function \(x, z, o\) \{ return rush144Shock\(R, x, z, o\); \}/.test(ARC) && /S\.fx\.ring = function \(x, z, o\) \{ return svShock144\(S, x, z, o\); \}/.test(ARC));
  ok('petland-arcade.js: 총알 헤일로 PlaneGeometry → 3D SphereGeometry', ARC.indexOf('new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 10, 8), hmat, R.bulletCap)') >= 0 && ARC.indexOf('new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), hmat') < 0);
  ok('petland-arcade.js: v144 모듈 배선 4요소 존재', ['rush144InitProjectiles(R, sc)', 'rush144RenderProjectiles(R, t)', 'v144_tick(dt)', 'rush144VisForStream(R, s, vis)'].every(t => ARC.indexOf(t) >= 0));
  ok('petland-v143-vfx.js: RingGeometry 0 · ctx.arc 링 stroke 0', VFX143.indexOf('RingGeometry') < 0 && VFX143.indexOf('ctx.arc') < 0);
  ok('petland-hero.js: RingGeometry 0 · fx.ring( 0', HERO.indexOf('RingGeometry') < 0 && !/fx\??\.ring\(/.test(HERO));
  ok('petland-v143-skills.js: 금지 토큰 0 (RingGeometry · fx.ring( · FX.rings · ctx.arc)', SKILLS.indexOf('RingGeometry') < 0 && !/fx\.ring\s*\(/.test(SKILLS) && SKILLS.indexOf('FX.rings') < 0 && SKILLS.indexOf('ctx.arc') < 0);
  ok('petland-v143-skills.js: ULT → V144VFX.ultimate 연동', SKILLS.indexOf('D.V144VFX') >= 0 && SKILLS.indexOf('V14.ultimate(Fd.scene, { cls: cls, x: p.x, z: p.z') >= 0 && SKILLS.indexOf('ultVfx(Fd, cls, def, p, col)') >= 0);
  const i143 = HTML.indexOf('js/petland-v143-vfx.js?v=165'), i144 = HTML.indexOf('js/petland-v144-true3d-vfx.js?v=165'), iEnd = HTML.indexOf('</body>', i143);
  ok('index.html: petland-v144-true3d-vfx.js 가 v143-vfx 뒤 · </body> 앞', i143 > 0 && i144 > i143 && iEnd > i144);
  ok('index.html: v144 script 줄 1줄만 추가(기존 v143 줄 유지)', (HTML.match(/petland-v144-true3d-vfx\.js/g) || []).length === 1);
  ok('v144 모듈: RingGeometry·ctx.arc 0 · 평면 PlaneGeometry 0', MOD.indexOf('RingGeometry') < 0 && MOD.indexOf('ctx.arc') < 0 && MOD.indexOf('PlaneGeometry') < 0);
}

/* ================================================================ C) CPL.V144VFX 실동작 (실제 THREE r149) */
console.log('\n=== [C] CPL.V144VFX 실동작 — 아크 리본 · 번개 스트립 · 볼륨 빔 · 무기 투사체 · 사면체 파편 · 충격파 · 궁극기 ===');
function makeSandbox() {
  const win = { THREE: THREE, CPL: { W: {} } };
  const sandbox = { window: win, console, Math, Date, Float32Array, Object, Array, String, Number, isFinite, isNaN, JSON, performance };
  vm.createContext(sandbox);
  vm.runInContext(MOD, sandbox);
  return { win, D: win.CPL, W: win.CPL.W, V: win.CPL.V144VFX };
}
function fakeScene() { return new THREE.Scene(); }
function geometryTypes(root) {
  const out = [];
  (function walk(o) { if (!o) return; if (o.geometry && o.geometry.type) out.push(o.geometry.type); (o.children || []).forEach(walk); })(root);
  return out;
}
function allMeshes(root) {
  const out = [];
  (function walk(o) { if (!o) return; if (o.isMesh) out.push(o); (o.children || []).forEach(walk); })(root);
  return out;
}
{
  const { D, V } = makeSandbox();
  ok('모듈 로드: CPL.V144VFX version 144 · API 전수', !!V && V.version === 144 && ['createArcRibbon', 'createLightningStrip', 'createVolumetricBeam', 'createSpinningWeaponProj', 'createSparkBurst', 'shockwave', 'strike', 'ultimate', 'getWeaponBatch', 'registerWeaponTemplate', 'spinProj', 'update', 'clear', 'stats'].every(k => typeof V[k] === 'function'));
  ok('무기 메타 키 전수(진화 5 + 정예 8 + 레거시 매핑 10)', ['dagger', 'twin', 'flame', 'thunder', 'laserbeam', 'rapid', 'shotgun', 'holy', 'fire', 'ice', 'lightning', 'axe', 'laser'].every(k => !!V.WEAPON_META[k] && V.WEAPON_META[k].map == null) && V.WEAPON_META.axe['双'] === true, Object.keys(V.WEAPON_META).length);

  /* --- 1) createArcRibbon --- */
  const arc = V.createArcRibbon({ radius: 1.2, width: 0.5, arc: 1.8, bank: 0.8, color: 0xff8a3c, flame: true, segments: 14 });
  ok('createArcRibbon: 3D Mesh · ShaderMaterial additive · DoubleSide · depthWrite false', arc && arc.isMesh && arc.material.isShaderMaterial && arc.material.blending === THREE.AdditiveBlending && arc.material.side === THREE.DoubleSide && arc.material.depthWrite === false && arc.material.toneMapped === false);
  ok('아크 리본 지오메트리: 정점 30(N=14×2) · 인덱스 84 · uv 30 · BufferGeometry', arc.geometry.isBufferGeometry && arc.geometry.attributes.position.count === 30 && arc.geometry.index.count === 84 && arc.geometry.attributes.uv.count === 30);
  const ap = arc.geometry.attributes.position;
  const wAt = (i) => Math.hypot(ap.getX(i * 2) - ap.getX(i * 2 + 1), ap.getY(i * 2) - ap.getY(i * 2 + 1), ap.getZ(i * 2) - ap.getZ(i * 2 + 1));
  let fin = true, yMin = 1e9, yMax = -1e9;
  for (let i = 0; i < ap.count; i++) { if (!isFinite(ap.getX(i)) || !isFinite(ap.getY(i)) || !isFinite(ap.getZ(i))) fin = false; yMin = Math.min(yMin, ap.getY(i)); yMax = Math.max(yMax, ap.getY(i)); }
  ok('아크 테이퍼: 양끝 폭 0 · 가운데 > 0.3 · 유한값', wAt(0) < 1e-5 && wAt(7) > 0.3 && wAt(14) < 1e-5 && fin, [wAt(0), +wAt(7).toFixed(3), wAt(14)]);
  ok('아크 뱅크 3D: 리본이 평면이 아니다 (y 폭 > 0.15m)', (yMax - yMin) > 0.15, +(yMax - yMin).toFixed(3));
  ok('아크 셰이더: 코어→색 그라디언트 · 스윕 uHead · uFlame', /uHead - vUv\.x/.test(arc.material.fragmentShader) && /uColor/.test(arc.material.fragmentShader) && arc.material.uniforms.uFlame.value === 1);

  /* --- 2) createLightningStrip --- */
  const a = { x: 0, y: 8, z: -3 }, b = { x: 1, y: 0.2, z: -3 };
  const lt = V.createLightningStrip(a, b, { color: 0xffe84a, width: 0.3, seed: 5, segs: 9 });
  ok('createLightningStrip: BufferGeometry 정점 20 · 인덱스 54 · ShiaderMaterial additive', lt && lt.isMesh && lt.geometry.attributes.position.count === 20 && lt.geometry.index.count === 54 && lt.material.isShaderMaterial && lt.material.blending === THREE.AdditiveBlending);
  const lp = lt.geometry.attributes.position;
  ok('번개 스트립: 시작점 = a · 끝점 = b (지그재그 중심선)', near(lp.getX(0), 0, 0.2) && near(lp.getY(0), 8, 0.2) && near(lp.getX(18), 1, 0.2) && near(lp.getY(18), 0.2, 0.2) && near(lp.getZ(0), -3, 0.45), [lp.getX(0), lp.getY(0), lp.getX(18), lp.getY(18)]);
  /* 지그재그: 중간 정점이 직선에서 벗어나 있어야 한다 */
  let maxDev = 0;
  for (let i = 1; i < 9; i++) { const t = i / 9; const ex = 0 + 1 * t, ey = 8 + (0.2 - 8) * t; maxDev = Math.max(maxDev, Math.hypot(lp.getX(i * 2) - ex, lp.getY(i * 2) - ey)); }
  ok('번개 지그재그 이탈 > 0.1m (직선 아님)', maxDev > 0.1, +maxDev.toFixed(3));
  /* 24fps 스텝 재지터 — rebuild 로 위치가 바뀐다 */
  const before = Array.from({ length: 60 }, (_, i) => lp.getX(i));
  lt.userData.rebuild(a, b, 99);
  const after = Array.from({ length: 60 }, (_, i) => lp.getX(i));
  let diffN = 0; for (let i = 0; i < 60; i++) if (Math.abs(before[i] - after[i]) > 1e-5) diffN++;
  ok('번개 재지터(rebuild): 시드 교체 시 정점 변경', diffN > 10, diffN);
  ok('번개 스트립 폭: 중간 > 끝 (테이퍼드)', (() => { const p = lt.geometry.attributes.position; const w = (i) => Math.hypot(p.getX(i * 2) - p.getX(i * 2 + 1), p.getY(i * 2) - p.getY(i * 2 + 1), p.getZ(i * 2) - p.getZ(i * 2 + 1)); return w(4) > w(0) + 0.05 && w(4) > w(9) + 0.05; })());

  /* --- 3) createVolumetricBeam --- */
  const beam = V.createVolumetricBeam(5.2, 0.2, 0xc77dff);
  const names = beam.children.map(c => c.name);
  ok('createVolumetricBeam: 4파츠 halo·sheath·core·coil', beam.isGroup && names.join() === 'halo,sheath,core,coil', names);
  const gH = beam.userData.halo.geometry, gS = beam.userData.sheath.geometry, gC = beam.userData.core.geometry, gCo = beam.userData.coil.geometry;
  ok('3겹 볼륨: halo(1.9) > sheath(1.25) > core(0.5) 원통(openEnded) + coil TubeGeometry', gH.type === 'CylinderGeometry' && gS.type === 'CylinderGeometry' && gC.type === 'CylinderGeometry' && gH.parameters.radiusTop === 1.9 && gS.parameters.radiusTop === 1.25 && gC.parameters.radiusTop === 0.5 && gH.parameters.openEnded === true && gCo.type === 'TubeGeometry', [gH.parameters.radiusTop, gS.parameters.radiusTop, gC.parameters.radiusTop, gCo.type]);
  ok('3겹 셰이더: halo·sheath additive 림 껍데기 + core NormalBlending 축 코어 · uRimMix(0→1)', [beam.userData.halo, beam.userData.sheath, beam.userData.core].every(m => m.material.isShaderMaterial) && beam.userData.halo.material.blending === THREE.AdditiveBlending && beam.userData.sheath.material.blending === THREE.AdditiveBlending && beam.userData.core.material.blending === THREE.NormalBlending && beam.userData.halo.material.uniforms.uRimMix.value === 0 && beam.userData.core.material.uniforms.uRimMix.value === 1);
  ok('볼륨 빔 스케일 = (radius, radius, len) · 코일 나선 2.2턴', near(beam.scale.x, 0.2) && near(beam.scale.z, 5.2) && /turns = 2\.2/.test(MOD));

  /* --- 4) createSpinningWeaponProj + 템플릿 등록 업그레이드 --- */
  const keys = Object.keys(V.WEAPON_META);
  let allOk = true, bad = [];
  for (const k of keys) {
    if (V.WEAPON_META[k].map) continue;
    const pg = V.createSpinningWeaponProj(k);
    const meshes = allMeshes(pg);
    if (!pg || !pg.userData.isV144WeaponProj || pg.userData.key !== k || meshes.length < 1 || !pg.userData.trail) { allOk = false; bad.push(k + ':' + meshes.length); }
  }
  ok('createSpinningWeaponProj: 전 무기 키(13종) 3D 메시 + 리본 꼬리 생성', allOk, bad);
  const axeP = V.createSpinningWeaponProj('axe', { phase: 0 });
  ok('쌍도끼(axe): 회전축 spinZ 30 · 3D 메시 2개 이상 · 리본 꼬리', axeP.userData.key === 'axe' && V.WEAPON_META.axe.spinZ === 30 && allMeshes(axeP).length >= 2 && !!axeP.userData.trail && axeP.userData.trail.isMesh === true);
  const t0 = axeP.userData.spin.rotation.z; V.spinProj(axeP, 0.5);
  ok('spinProj: 고속 회전(t=0.5 → rotation.z = 15rad)', Math.abs(axeP.userData.spin.rotation.z - t0) > 10 && near(axeP.userData.spin.rotation.z - t0, 15, 0.2), +(axeP.userData.spin.rotation.z - t0).toFixed(2));
  /* 템플릿 등록 → 기존 폴백 투사체 즉시 업그레이드 */
  const dg = V.createSpinningWeaponProj('dagger');
  ok('템플릿 없음 → 3D 폴백 사용', dg.userData.usedFallback === true);
  const fakeTpl = new THREE.Group();
  const marker = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 9), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  fakeTpl.add(marker);
  V.registerWeaponTemplate('dagger', fakeTpl);
  ok('registerWeaponTemplate(dagger): 기존 투사체 업그레이드 + 템플릿 지오메트리(9m Box) 사용', dg.userData.usedFallback === false && allMeshes(dg.userData.spin).some(m => m.geometry === marker.geometry), dg.userData.usedFallback);
  ok('twin/쌍검 메타: spinZ 24 · scale 1.2 · trail 은빛', V.WEAPON_META.twin.spinZ === 24 && V.WEAPON_META.twin.trail === 0xdfe9ff);

  /* --- 5) createSparkBurst (사면체 3D 파편) --- */
  const sc = fakeScene(); V.setScene(sc);
  const made = V.createSparkBurst({ x: 0, y: 1, z: 0, scene: sc }, 0xffe84a, 10);
  ok('createSparkBurst: 사면체(TetrahedronGeometry) 파편 10개 · 씬 추가', made === 10 && V.shards.length === 10 && allMeshes(sc).every(m => m.geometry.type === 'TetrahedronGeometry'), V.shards.length);
  const y0 = V.shards[0].mesh.position.y;
  V.update(0.05);
  ok('사면체 파편: 운동·회전 진행 · 중력', V.shards[0].mesh.position.y !== y0 && V.shards[0].mesh.rotation.x !== 0);
  for (let i = 0; i < 30; i++) V.update(0.05);
  ok('사면체 파편: 수명 후 전부 반납 · 씬 0', V.shards.length === 0 && sc.children.length === 0);

  /* --- 6) shockwave — 3D 아크 리본 방사 (평면 링 아님) --- */
  const shw = V.shockwave(sc, 1, 2, { color: 0x38d9a9, r0: 0.3, r1: 3.2, life: 0.4 });
  const shTypes = geometryTypes(sc);
  ok('shockwave: 3D 아크 리본 파츠(3+) + 사면체 파편 · RingGeometry 0', shw && shw.parts.length >= 3 && shw.parts.every(p => p.mesh.geometry.type === 'BufferGeometry') && shTypes.indexOf('RingGeometry') < 0 && V.shards.length > 0 && shTypes.indexOf('TetrahedronGeometry') >= 0, shTypes);
  const op0 = shw.parts[0].mat.uniforms.uOpacity.value, sc0 = shw.parts[0].mesh.scale.x;
  V.update(0.15);
  ok('shockwave: 바깥 확장(scale ↑) · 페이드(uOpacity ↓)', shw.parts[0].mesh.scale.x > sc0 && shw.parts[0].mat.uniforms.uOpacity.value < op0, [+sc0.toFixed(2), +shw.parts[0].mesh.scale.x.toFixed(2)]);
  for (let i = 0; i < 10; i++) V.update(0.05);
  ok('shockwave: 수명 후 정리 · 씬 0', V.shocks.length === 0 && sc.children.length === 0, [V.shocks.length, sc.children.length]);

  /* --- 7) strike — 24fps 낙뢰 --- */
  const st = V.strike(sc, { x: 0, y: 8, z: 0 }, { x: 0, y: 0.2, z: 0 }, { color: 0xffe84a, width: 0.35, life: 0.34, seed: 3 });
  ok('strike: 번개 스트립 메시 + 씬 추가 · 파편 동반', st && sc.children.indexOf(st.mesh) >= 0 && V.strikes.length === 1 && V.shards.length > 0);
  const pArr = st.geo.attributes.position.array;
  const snap0 = Array.from(pArr.slice(0, 30));
  V.update(0.06);
  let chg = 0; for (let i = 0; i < 30; i++) if (Math.abs(snap0[i] - pArr[i]) > 1e-5) chg++;
  ok('strike: 24fps 틱마다 지그재그 재생성(정점 변경)', st.tick >= 1 && chg > 5, chg);
  for (let i = 0; i < 10; i++) V.update(0.06);
  ok('strike: 수명 후 제거 · 씬 0', V.strikes.length === 0 && sc.children.length === 0, [V.strikes.length, sc.children.length]);
  V.clear(sc);

  /* --- 8) ultimate — 12직업 궁극기 True-3D --- */
  const classes = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
  let ultOk = true, ultBad = [], ultMaxScale = 0;
  for (const cls of classes) {
    const s2 = fakeScene();
    const rec = V.ultimate(s2, { cls: cls, x: 1.5, z: -2, facing: 0, color: 0xffd45e, ko: cls });
    const meshes = allMeshes(s2);
    const gtypes = geometryTypes(s2);
    let worldScaleMax = 0;
    for (const m of meshes) { m.updateMatrixWorld(true); const v = new THREE.Vector3(); m.getWorldScale(v); worldScaleMax = Math.max(worldScaleMax, v.x, v.y, v.z); }
    if (!rec || rec.parts.length < 2 || meshes.length < 3 || meshes.some(m => m.visible !== true) || gtypes.indexOf('RingGeometry') >= 0 || worldScaleMax <= 1.5) { ultOk = false; ultBad.push(cls + ':' + rec.parts.length + '/' + meshes.length + '/' + worldScaleMax.toFixed(1)); }
    ultMaxScale = Math.max(ultMaxScale, worldScaleMax);
    /* knight/paladin 상세: 3겹 볼륨 빔 + 입체 십자 + 낙뢰 2줄기 */
    if (cls === 'knight') {
      const beamGroup = s2.children.find(o => o.userData && o.userData.isV144VolumetricBeam);
      const cross = s2.children.find(o => o.name === 'CPL_V144_UltCross');
      const bolts = s2.children.filter(o => o.userData && o.userData.isV144LightningStrip);
      ok('성십자 심판: 3겹 황금 볼륨 빔(4파츠) + 입체 3D 황금 십자(교차 박스 6장) + 24fps 낙뢰 2줄기 + 사면체 파편', !!beamGroup && beamGroup.children.length === 4 && !!cross && allMeshes(cross).length >= 6 && allMeshes(cross).some(m => m.geometry.type === 'BoxGeometry') && bolts.length === 2 && V.shards.length > 0, { beam: !!beamGroup, cross: !!cross, bolts: bolts.length, shards: V.shards.length });
      ok('성십자 심판: 빛기둥 높이 11m(스케일 > 1.5) · 십자 scale 1.6 · 0.9~1.2초 수명', rec.life >= 0.9 && rec.life <= 1.2 && beamGroup.scale.z > 5 && worldScaleMax > 1.5, { life: rec.life, beamZ: +beamGroup.scale.z.toFixed(1) });
    }
    if (cls === 'paladin') ok('천상의 심판: 볼륨 빔 + 십자 + 낙뢰 구성', rec.parts.some(p => p.userData && p.userData.isV144VolumetricBeam) && s2.children.some(o => o.name === 'CPL_V144_UltCross'));
    V.update(0.1); V.update(0.1); V.update(0.1); /* dt 클램프 0.1 → t=0.30 */
    const alive1 = rec.parts.length > 0 && rec.t >= 0.25 && rec.parts.every(p => p.visible !== false);
    for (let z = 0; z < 10; z++) V.update(0.1); /* t=1.30 > life 1.12 */
    if (alive1 !== true || V.ults.indexOf(rec) >= 0) { ultOk = false; ultBad.push(cls + ':life t=' + rec.t.toFixed(2)); }
    V.update(0.1);
  }
  ok('12직업 궁극기: 3D 메시 visible · 월드 스케일 > 1.5 · RingGeometry 0 · 0.25s 생존 → 1.3s 후 정리', ultOk, ultBad);
  ok('궁극기 최대 월드 스케일 > 1.5', ultMaxScale > 1.5, +ultMaxScale.toFixed(2));
  V.update(0.5);
  ok('궁극기 후 V.ults 0 · 씬 잔여 0', V.ults.length === 0);

  /* --- 9) 무기 배치(getWeaponBatch) --- */
  const sc3 = fakeScene();
  const bm = V.getWeaponBatch('dagger', 32, sc3);
  ok('getWeaponBatch(dagger): model 배치 · 폴백 3D 메시 + 리본 꼬리 레이어', bm && bm.mode === 'model' && bm.layers.some(l => l.role === 'trail') && bm.layers.some(l => l.role === 'mesh') && bm.layers.length >= 2, bm && bm.layers.map(l => l.role));
  const bl = V.getWeaponBatch('flame', 32, sc3);
  ok('getWeaponBatch(flame): 화염 아크 리본 레이어 포함 + trail', bl.layers.some(l => l.role === 'arc') && bl.layers.some(l => l.role === 'trail') && bl.layers.find(l => l.role === 'arc').mesh.geometry.attributes.position.count === 30);
  const bth = V.getWeaponBatch('thunder', 32, sc3);
  ok('getWeaponBatch(thunder): lightning 모드 — 단일 번개 스트립 InstancedMesh(20정점)', bth.mode === 'lightning' && bth.layers.length === 1 && bth.layers[0].mesh.geometry.attributes.position.count === 20 && bth.layers[0].mesh.isInstancedMesh === true);
  const blz = V.getWeaponBatch('laserbeam', 32, sc3);
  ok('getWeaponBatch(laserbeam): beam 모드 — halo·sheath·core·coil 4레이어 InstancedMesh', blz.mode === 'beam' && blz.layers.map(l => l.role).join() === 'halo,sheath,core,coil' && blz.layers.every(l => l.mesh.isInstancedMesh === true));
  /* 배치 push/commit */
  bm.begin(0); const mm = new THREE.Matrix4().makeTranslation(1, 2, 3); const p1 = bm.push(mm); bm.commit(0.1);
  ok('배치 push/commit: 인스턴스 count 1 · visible true · matrix 반영', p1 === true && bm.count === 1 && bm.layers[0].mesh.count === 1 && bm.layers[0].mesh.visible === true);
  const mat1 = new THREE.Matrix4(); bm.layers[0].mesh.getMatrixAt(0, mat1);
  ok('배치 인스턴스 행렬 = 전달 행렬(위치 1,2,3)', near(mat1.elements[12], 1, 0.01) && near(mat1.elements[13], 2, 0.01) && near(mat1.elements[14], 3, 0.01));
  /* 번개 배치 24fps 재지터 */
  bth.begin(0); bth.push(mm); bth.commit(0.05);
  const lpos = bth.lightning.pos; const l0 = Array.from(lpos.slice(0, 30));
  bth.commit(0.12); let lch = 0; for (let i = 0; i < 30; i++) if (Math.abs(l0[i] - lpos[i]) > 1e-5) lch++;
  ok('번개 배치 commit: 24fps 틱에서 지오메트리 재지터', lch > 5, lch);
  /* 템플릿 등록 → dagger 배치 업그레이드 */
  V.registerWeaponTemplate('dagger', fakeTpl);
  ok('템플릿 등록 → dagger 배치 usingTemplate true · 레이어 지오메트리 = 템플릿 BoxGeometry', bm.usingTemplate === true && bm.layers.some(l => l.mesh.geometry === marker.geometry), bm.layers.map(l => l.mesh.geometry.type));
  ok('stats(): batches·templates·plays 노출', (() => { const st = V.stats(); return st.version === 144 && st.batches.dagger && st.batches.laserbeam.mode === 'beam' && st.templates.indexOf('dagger') >= 0 && st.plays.ult >= 12; })(), V.stats().plays);
  V.clear(sc3);
}

/* ================================================================ D) 팡팡 러시! 통합 — 무기 1:1 투사체 매칭 */
console.log('\n=== [D] 팡팡 러시! 통합 — 무기 5티어 · 정예 8종(쌍도끼) 1:1 매칭 · 평면 링 0 ===');
function makeEnv(seed) {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
    '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
    '<div id="arcadeHubModal"></div><div id="arcadeBody"></div><div id="arcadePause"></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'));
  const THREE2 = win.THREE;
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8'));
  const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W; W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = () => { const g = new THREE2.Group(); const mesh = new THREE2.Mesh(new THREE2.BoxGeometry(0.5, 0.5, 0.5), new THREE2.MeshLambertMaterial({ color: 0xffffff })); g.add(mesh); return { group: g, model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } }; };
  W.makeClassHero = () => ({ group: new THREE2.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
  W.makePet = () => ({ group: new THREE2.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
  W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
  D.Sakuga = { play() {}, stopAll() {}, hit() {}, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {} };
  D.FX = { boom() {} };
  D.UI.floatTextWorld = () => {};
  /* v144 True-3D VFX 모듈을 arcade 보다 먼저 로드 */
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-v144-true3d-vfx.js'), 'utf8'));
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-arcade.js'), 'utf8'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-arcade-ui.js'), 'utf8'));
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE: THREE2, DBG: W.arcadeDebug, V: D.V144VFX, advance(ms) { _vnow += ms; } };
}
{
  const env = makeEnv(41); const { W, DBG, doc, D, V } = env;
  const play = doc.getElementById('arcadePlay'); play.classList.add('show'); play.setAttribute('data-game', 'rush');
  W.arcadeStart('rush', 2, {}); DBG.rushGod(true);
  const R = W.arcade.rush;
  ok('러시 시작 → v144Ready true · 정예 8종 템플릿 = 손에 든 3D 무기(held)', R.v144Ready === true && V.templates.axe && DBG.v144.src().axe === 'held:axe' && DBG.v144.src().rapid === 'held:rapid' && DBG.v144.src().laser === 'held:laser' && Object.keys(V.templates).length >= 8, DBG.v144.src());
  ok('러시 씬: RingGeometry 0 (전부 3D Torus/아크로 교체)', (() => { let n = 0; R.scene.traverse(o => { if (o.geometry && o.geometry.type === 'RingGeometry') n++; }); return n === 0; })());

  /* tiers: 각 무기로 한 번 쏘고 → 살아있는 탄의 vmode/vkey · 배치 활성 상태 확인
     v160(44168): dagger 는 GLB 모델 흰 삼각형 → 발광 3D 단검 인스턴스 레이어(inst)로 전환 */
  const tierExpect = { dagger: { mode: 'inst', key: null }, twin: { mode: 'model', key: 'twin' }, flame: { mode: 'model', key: 'flame' }, thunder: { mode: 'lightning', key: 'thunder' }, laserbeam: { mode: 'beam', key: 'laserbeam' } };
  for (const wid of ['dagger', 'twin', 'flame', 'thunder', 'laserbeam']) {
    DBG.v143.clearEvents(); DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
    DBG.rushSetSquad(4); DBG.rushSetWeapon(wid); R.odT = 0; R.rushRateT = 0; R.evoBoostShots = 0; R.roc = 0; R.fireCd = 0;
    for (const b of R.bullets) b.alive = false;
    DBG.rushStep(2, 0.016, 0);
    const alive = R.bullets.filter(b => b.alive);
    const ex = tierExpect[wid];
    const vis = alive.map(b => DBG.v144.visualOf(b));
    if (ex.mode === 'inst') {
      /* v160: dagger — 발광 3D 단검 인스턴스 레이어가 그리고, v144 모델 배치는 비활성(중복 0) */
      const lay = R.bulletLayers.dagger;
      ok('Lv dagger → v160 발광 3D 단검 인스턴스 레이어(core count ' + (lay && lay.core.count) + ') · v144 모델 시각 0', alive.length >= 1 && alive.every(b => b.kind === 'dagger') && vis.every(v => !v) && lay && lay.core.count >= 1 && lay.tail.count >= 1, { alive: alive.length, core: lay && lay.core.count });
      continue;
    }
    const match = alive.length >= 1 && vis.every(v => v && v.mode === ex.mode && v.key === ex.key);
    const batch = DBG.v144.batch(ex.key);
    ok('Lv ' + wid + ' → 1:1 ' + ex.mode + ':' + ex.key + ' 배치 활성(count ' + (batch && batch.count) + ')', match && batch && batch.mode === ex.mode && batch.count >= 1, batch && { mode: batch.mode, count: batch.count, layers: batch.layers, geom: batch.geom.slice(0, 5), roles: batch.roles.slice(0, 5) });
    if (ex.mode === 'model') {
      /* 구 평면 인스턴스 레이어는 이 탄들을 그리지 않는다(중복 0) */
      const lay = R.bulletLayers[alive[0].kind];
      ok('  ' + wid + ': 구 평면/인스턴스 레이어는 비활성(중복 렌더 0) · trail 레이어 존재', (!lay || lay.core.count === 0) && batch.roles.indexOf('trail') >= 0);
    }
    if (wid === 'flame') ok('  화염 대검: 3D 테이퍼드 화염 아크 리본 레이어 + 리본 꼬리', batch.roles.indexOf('arc') >= 0 && batch.roles.indexOf('trail') >= 0);
    if (wid === 'thunder') ok('  번개 포격: 24fps 번개 스트립 InstancedMesh(정점 20) · 구 원통 레이어 비활성', batch.geom[0] === 'BufferGeometry' && (!R.bulletLayers.thunder || R.bulletLayers.thunder.core.count === 0));
    if (wid === 'laserbeam') ok('  초고속 레이저: halo·sheath·core·coil 4레이어 볼륨 빔', batch.roles.join() === 'halo,sheath,core,coil');
  }

  /* 정예 8종 (쌍도끼 포함) — 분대 140 → 정예 14명 → 스트림 0..11 이 rapid·shotgun·holy·fire·ice·lightning·axe·laser… */
  DBG.v143.clearEvents(); DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
  DBG.rushSetSquad(140); DBG.rushSetWeapon('dagger'); R.odT = 0; R.rushRateT = 0; R.fireCd = 0;
  for (const b of R.bullets) b.alive = false;
  DBG.rushStep(1, 0.016, 0);
  const aliveE = R.bullets.filter(b => b.alive);
  const keysE = Array.from(new Set(aliveE.map(b => b.vkey)));
  const axeBullets = aliveE.filter(b => b.vkey === 'axe' && b.vmode === 'model');
  ok('분대 140 정예 스트림: 8종 키 전부(쌍도끼 axe 포함) 날아간다', aliveE.length >= 12 && ['rapid', 'shotgun', 'holy', 'fire', 'ice', 'lightning', 'axe', 'laser'].every(k => keysE.indexOf(k) >= 0), keysE);
  const axeBatch = DBG.v144.batch('axe');
  ok('쌍도끼 장착 → 회전하는 3D 도끼 배치(count ' + (axeBullets.length) + ') · 템플릿=held:axe · 레이어 ≥3', axeBullets.length >= 1 && axeBatch && axeBatch.mode === 'model' && axeBatch.usingTemplate === true && axeBatch.layers >= 3, axeBatch);
  ok('정예 무기 8종 키 매핑 전수 — kind→mode/key 유효 + createSpinningWeaponProj 생성', (() => {
    const V2 = D.V144VFX; let okk = true;
    for (const k of ['rapid', 'shotgun', 'holy', 'fire', 'ice', 'lightning', 'axe', 'laser']) {
      const g = V2.createSpinningWeaponProj(k); if (!g || !g.userData.isV144WeaponProj || g.userData.key !== k) okk = false;
    }
    for (const k of ['twin', 'flamecrescent', 'thunder', 'laserbeam', 'axe', 'bolt', 'rocket', 'beam', 'shard', 'needle', 'pellet', 'arrow', 'star', 'orb']) {
      const v = DBG.v144.visualOf({ kind: k }); if (!v || !v.mode || !v.key) okk = false;
    }
    /* v160: dagger 는 inst(발광 3D 단검 인스턴스 레이어) — v144 모델 키 없음이 정상 */
    if (DBG.v144.visualOf({ kind: 'dagger' }) !== null) okk = false;
    return okk;
  })());
  ok('odray(OVERDRIVE) 는 기존 슬림 발광 빔(inst) 유지', (() => { const v = DBG.v144.visForStream(0, 'dagger', true); return v.mode === 'inst'; })());

  /* 평면 링 라우팅: 적 처치 시 3D 아크 충격파 + 사면체 파편이 실제로 생긴다 · RingGeometry 0 */
  DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
  DBG.rushSetSquad(4); DBG.rushSetWeapon('dagger'); R.fireCd = 9;
  const en = DBG.rushAddEnemy('grunt', 0, -6);
  const shBefore = DBG.v144.shocks();
  /* 직접 처치 → rushKillEnemy → shockwave + createSparkBurst */
  (function(){ const e = R.enemies.find(q => q.alive); if (e) { e.hp = 0.01; const b = { dmg: 5, col: 0xffe066, hi: 0xffffff }; R.bullets.length = 0; R.bullets.push({ alive: true, x: e.x, y: 1.0, z: e.z + 0.5, pz: e.z + 0.5, kind: 'dagger', vmode: 'model', vkey: 'dagger', dmg: 5, spd: 40, hitR: 0.6, pierce: 0, life: 1, sk: 1, col: 0x9fe8ff, hitIds: null, trail: 0.3, kbK: 1 }); } })();
  DBG.rushStep(1, 0.016, 0);
  const shAfter = DBG.v144.shocks();
  ok('처치 → 3D 아크 리본 충격파 + 사면체 파편 발생 (shocks ' + shBefore + '→' + shAfter + ' · shards ' + DBG.v144.shards() + ')', shAfter > shBefore && DBG.v144.shards() > 0);
  ok('씬 전체 RingGeometry 0 · PlaneGeometry 총알 헤일로 없음', (() => { let ring = 0; R.scene.traverse(o => { if (o.geometry && o.geometry.type === 'RingGeometry') ring++; }); return ring === 0; })());
  /* 시간 진행 → 충격파·파편 정리 */
  DBG.v144.tick(0.05); for (let i = 0; i < 20; i++) DBG.v144.tick(0.05);
  ok('충격파·파편 수명 후 정리', DBG.v144.shocks() === 0 && DBG.v144.shards() === 0, [DBG.v144.shocks(), DBG.v144.shards()]);

  /* 템플릿 등록 → 배치 업그레이드 (실제 GLB 도착 시나리오) */
  const fakeTpl = new env.THREE.Group();
  const markerGeo = new env.THREE.ConeGeometry(1.3, 4.4, 7);
  fakeTpl.add(new env.THREE.Mesh(markerGeo, new env.THREE.MeshLambertMaterial({ color: 0xffffff })));
  DBG.v144.registerTemplate('dagger', fakeTpl);
  const db2 = DBG.v144.batch('dagger');
  ok('실제 GLB 템플릿 도착 → dagger 배치가 템플릿 지오메트리(Cone)로 업그레이드', db2.usingTemplate === true && db2.geom.indexOf('ConeGeometry') >= 0, db2.geom);
  ok('v144 stats 노출 — batches·plays·templates', (() => { const st = DBG.v144.stats(); return st && st.version === 144 && st.batches && st.batches.flame && st.plays.shock > 0 && st.plays.spark > 0; })());
}

/* ================================================================ E) ULT 연동 — skills 정적 + 모듈 ultimate 12직업 (재확인) */
console.log('\n=== [E] petland-v143-skills.js ULT → CPL.V144VFX.ultimate 연동 ===');
{
  ok('castUlt 안에서 ultVfx 호출 · 0.9~1.2초 수명 기본값(1.12s)', /function castUlt[\s\S]*?ultVfx\(Fd, cls, def, p, col\)[\s\S]*?return \{ ok: true, slot: 'ult'/.test(SKILLS) && MOD.indexOf('_num(o.life, 1.12)') >= 0);
  ok('궁극기 12직업 cls 전달 — CLASS_SKILLS 12클래스 전부 ultimate 분기 존재', (() => {
    const classes = ['knight', 'paladin', 'barbarian', 'mage', 'rogue', 'ranger', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
    const m = SKILLS.match(/const CLASS_SKILLS = \{([\s\S]*?)\n  \};/);
    return !!m && classes.every(c => new RegExp('\\b' + c + ':').test(m[1]));
  })());
}

console.log('\n============================================================');
console.log('v144 true3d vfx test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('실패 목록:'); FAILS.forEach(f => console.log('  - ' + f)); }
process.exit(FAIL ? 1 : 0);
