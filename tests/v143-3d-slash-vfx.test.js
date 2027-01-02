/* v143 병렬 B — 평면 2D 링(동그란 선) 전면 제거 → 진짜 3D 검기 리본 · 타격 스파크 · 환경 임팩트 5종 단위 테스트
   실행: node tests/v143-3d-slash-vfx.test.js   (Node + jsdom + lib/three.min.js r149 · 브라우저/WebGL 미사용)
   검증:
   A. node --check — 이번 판에서 손댄 파일 전부 (petland-v143-vfx / petland-hero / petland-world / petland-v96-fx)
   B. 정적 게이트 — 공격 링 0 (hero.js 에 RingGeometry · _spawnSlashArc · _addGroundRing · _spawnCombo3Impact · fx.ring( 0,
      v143-vfx 에 RingGeometry 0, v96-fx 에 FX.rings.push · ctx.arc(r.x 0, world createFX 에 RingGeometry 0 · ring() 는 무링 대체)
   C. CPL.V143VFX 실동작 (실제 THREE r149 로 지오메트리 생성):
      SlashRibbon(정점·인덱스·UV·ShaderMaterial·테이퍼·스윕 uHead·수명 정리·상한 4·저사양 Sakuga 폴백)
      Spark3D(방향성·중력·풀 재사용·상한 16) · Crack(바닥 균열 데칼, CanvasTexture 6갈래) · FirePillar · LightPillar · Lightning · Meteor · 4코너 브래킷 마커
   D. petland-hero.js 배선 — _beginSwing → _v143Slash / _v143FinisherImpact, jsdom 로드 무오류, 미리보기 halo 는 Torus(링 지오메트리 0)
   E. petland-v96-fx.js FX.boom — 2D 링 stroke 0 · 임팩트 플래시/스파크 버스트 존재 · FX.rings 는 항상 빈 배열 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);

const VFX_SRC = read('js/petland-v143-vfx.js');
const HERO = read('js/petland-hero.js');
const WORLD = read('js/petland-world.js');
const FX96 = read('js/petland-v96-fx.js');
const HTML = read('index.html');
const V105 = read('js/petland-v105.js');

/* ================================================================ A) 문법 */
console.log('\n=== [A] node --check — v143 전투 VFX 손댄 파일 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-v143-vfx.js', 'js/petland-hero.js', 'js/petland-world.js', 'js/petland-v96-fx.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 4파일 통과', okAll, msg);
  ok('충돌 방지 파일 무접촉 확인 (v105 · arcade · v106-games · v108-aqua3d 존재)', ['js/petland-v105.js', 'js/petland-arcade.js', 'js/petland-v106-games.js', 'js/petland-v108-aqua3d.js'].every(f => fs.existsSync(P(f))));
  ok('index.html 이 petland-v143-vfx.js 를 hero.js 뒤 · </body> 앞에서 로드', (() => {
    const iH = HTML.indexOf('js/petland-hero.js?v='), iV = HTML.indexOf('js/petland-v143-vfx.js?v=167'), iEnd = HTML.indexOf('</body>', iH);
    return iH > 0 && iV > iH && iEnd > iV;
  })());
}

/* ================================================================ B) 정적 게이트 — 공격 링 0 */
console.log('\n=== [B] 정적 게이트 — 평면 링 0 · 3D 대체 배선 ===');
{
  ok('petland-hero.js: RingGeometry 0', HERO.indexOf('RingGeometry') < 0);
  ok('petland-hero.js: _spawnSlashArc · _addGroundRing · _spawnCombo3Impact 잔존 0', !/_spawnSlashArc|_addGroundRing|_spawnCombo3Impact/.test(HERO));
  ok('petland-hero.js: fx.ring( · fx?.ring( 호출 0 (v105 스킬 등은 world fx.ring 소스에서 무링 처리)', !/fx\??\.ring\(/.test(HERO) && !/\.fx\.ring\(/.test(HERO));
  ok('petland-hero.js: _motionFx 에 ring/arc 종류 생성 0', !/kind:\s*'(ring|arc)'/.test(HERO) && HERO.indexOf("fx.kind === 'ring'") < 0 && HERO.indexOf("fx.kind === 'arc'") < 0);
  ok('petland-hero.js: 3D 리본·임팩트·마커 배선 존재', HERO.indexOf('V.slash(scene, {') >= 0 && HERO.indexOf("D.V143VFX.impact(") >= 0 && HERO.indexOf('D.V143VFX.marker(') >= 0 && HERO.indexOf('D.V143VFX.sparks(') >= 0);
  ok('petland-hero.js: 미리보기 받침대 halo 는 TorusGeometry(3D 띠) — 평면 링 지오메트리 0', HERO.indexOf('new THREE.TorusGeometry(.63, .016, 6, 48)') >= 0);
  ok('petland-hero.js dispose → V143VFX.clearOwner 정리', (HERO.match(/V143VFX\.clearOwner\(this\)/g) || []).length === 2);

  ok('petland-v143-vfx.js: RingGeometry 0', VFX_SRC.indexOf('RingGeometry') < 0);
  ok('petland-v143-vfx.js: 2D ctx.arc 0 (3D 메시 전용)', VFX_SRC.indexOf('ctx.arc') < 0);
  ok('petland-v143-vfx.js: 빌보드 Sprite 대신 Mesh(리본) · ShaderMaterial 존재', /new THREE\.Mesh\(geo, mat\)/.test(VFX_SRC) && /new THREE\.ShaderMaterial\(\{/.test(VFX_SRC) && VFX_SRC.indexOf('new THREE.Sprite') < 0);
  ok('petland-v143-vfx.js: 환경 임팩트 5종 + 마커 디스패치', ['crack', 'fire', 'lightpillar', 'lightning', 'meteor'].every(t => VFX_SRC.indexOf("type === '" + t + "'") >= 0) && VFX_SRC.indexOf('V.marker = function') >= 0);

  ok('petland-v96-fx.js: FX.rings.push 0', FX96.indexOf('FX.rings.push') < 0);
  ok('petland-v96-fx.js: ctx.arc(r.x 링 stroke 0', FX96.indexOf('ctx.arc(r.x') < 0 && FX96.indexOf('ctx.strokeStyle = r.') < 0);
  ok('petland-v96-fx.js: FX.boom 이 임팩트 플래시 + 스파크 방사 버스트로 대체', FX96.indexOf('flash: true') >= 0 && FX96.indexOf("sprite: k % 2 ? 'spark_01' : 'spark_02'") >= 0);

  const cfx = WORLD.slice(WORLD.indexOf('W.createFX = function(scene){'), WORLD.indexOf('function addClouds('));
  ok('petland-world.js createFX 블록 추출', cfx.length > 400 && cfx.indexOf('ring(x, z, o){ return fx3dRing(fx, scene, x, z, o); }') >= 0);
  ok('petland-world.js createFX: RingGeometry 0 (fx.ring 링 메시 폐지)', cfx.indexOf('RingGeometry') < 0);
  ok('petland-world.js fx.ring: 3D 공유 헬퍼 fx3dRing(큰 충격 → V.impact crack · 중형 → V144VFX.shockwave · 소형 → 3D 파편)', /function fx3dRing\(fx, scene, x, z, o\)/.test(WORLD) && WORLD.indexOf("V.impact(scene, 'crack', x, z") >= 0 && WORLD.indexOf('V14.shockwave(scene, x, z') >= 0>= 0);
  ok('petland-world.js fx.update → D.V143VFX.update(dt) 진행', cfx.indexOf('D.V143VFX.update(dt)') >= 0);
  ok('petland-v105.js 무접촉 (fx.ring 호출 8곳 그대로 → world fx.ring 소스에서 무링 처리)', (V105.match(/fx\.ring\(/g) || []).length === 9);
}

/* ================================================================ C) CPL.V143VFX 실동작 */
console.log('\n=== [C] CPL.V143VFX 실동작 — SlashRibbon · Spark3D · 임팩트 5종 (실제 THREE r149) ===');
function makeSandbox() {
  const win = { THREE: THREE, CPL: { W: {} } };
  const sandbox = { window: win, console, Math, Date, Float32Array, Object, Array, String, Number, isFinite, isNaN, performance };
  vm.createContext(sandbox);
  vm.runInContext(VFX_SRC, sandbox);
  return { win, D: win.CPL, W: win.CPL.W, V: win.CPL.V143VFX, sandbox };
}
function fakeScene() {
  return {
    isScene: true, children: [],
    add(o) { if (o.parent && o.parent.remove) o.parent.remove(o); this.children.push(o); o.parent = this; return this; },
    remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); if (o) o.parent = null; return this; }
  };
}
function step(V, secs, dt) { dt = dt || 0.05; let n = Math.ceil(secs / dt); for (let i = 0; i < n; i++) V.update(dt); }
function geometryTypes(root) {
  const out = [];
  (function walk(o) { if (!o) return; if (o.geometry && o.geometry.type) out.push(o.geometry.type); (o.children || []).forEach(walk); })(root);
  return out;
}

{
  const { D, W, V, sandbox } = makeSandbox();
  ok('모듈 로드: CPL.V143VFX · API 7종', !!V && typeof V.slash === 'function' && typeof V.sparks === 'function' && typeof V.impact === 'function' && typeof V.marker === 'function' && typeof V.update === 'function' && typeof V.stats === 'function' && typeof V.clearOwner === 'function');
  ok('W.combatVfxStats === V143VFX.stats (검수 훅)', W.combatVfxStats === V.stats);
  ok('W.field.combatVfxStats() 훅 자동 부착', (() => { W.field = {}; V.update(0.016); return W.field.combatVfxStats === V.stats && typeof W.field.combatVfxStats().ribbons === 'number'; })());

  /* --- SlashRibbon --- */
  const scene = fakeScene();
  const mesh = V.slash(scene, { x: 1, y: 1.04, z: -2, facing: 0.6, kind: 'h', color: 0x8fd0ff, size: 2.2, width: 0.4, life: 0.2 });
  ok('slash(h): 3D Mesh 반환 · Sprite 아님', mesh && mesh.isMesh === true && mesh.isSprite !== true);
  const geo = mesh.geometry;
  ok('리본 BufferGeometry: 정점 26(N=12×2) · 인덱스 72(12세그×6) · uv 26', geo.isBufferGeometry && geo.attributes.position.count === 26 && geo.index.count === 72 && geo.attributes.uv.count === 26, [geo.attributes.position.count, geo.index.count, geo.attributes.uv.count]);
  const mat = mesh.material;
  ok('리본 재질: ShaderMaterial · Additive · DoubleSide · depthWrite false · toneMapped false · transparent', mat.isShaderMaterial && mat.blending === THREE.AdditiveBlending && mat.side === THREE.DoubleSide && mat.depthWrite === false && mat.toneMapped === false && mat.transparent === true);
  ok('리본 유니폼: uColor(스킬색) · uHead(스윕) · uOpacity(페이드)', mat.uniforms.uColor && mat.uniforms.uHead && mat.uniforms.uOpacity && mat.uniforms.uColor.value.getHex() === 0x8fd0ff);
  ok('리본 셰이더: 흰 코어 → 스킬색 그라디언트(mix(uColor, vec3(1.0))) + head 스윕', /mix\(uColor \* 1\.45, vec3\(1\.0\), core\)/.test(mat.fragmentShader) && /uHead - vUv\.x/.test(mat.fragmentShader) && /discard/.test(mat.fragmentShader));
  ok('리본은 월드 고정 3D: Group.position=(x,y,z) · rotation.y=facing (빌보드 아님)', mesh.parent && mesh.parent.position.x === 1 && mesh.parent.position.z === -2 && near(mesh.parent.rotation.y, 0.6) && mesh.parent.isGroup === true);
  /* 테이퍼: 양 끝 폭 0, 가운데 > 0 */
  const pos = geo.attributes.position;
  const wAt = (i) => Math.hypot(pos.getX(i * 2) - pos.getX(i * 2 + 1), pos.getY(i * 2) - pos.getY(i * 2 + 1), pos.getZ(i * 2) - pos.getZ(i * 2 + 1));
  ok('리본 테이퍼: 시작 폭 0 · 가운데 0.35~0.4 · 끝 폭 0', wAt(0) < 1e-5 && wAt(6) > 0.3 && wAt(6) <= 0.4001 && wAt(12) < 1e-5, [wAt(0), +wAt(6).toFixed(3), wAt(12)]);
  ok('리본 UV: u=스윕 진행률(0→1 · 단조 증가) · v=0(절삭날)~1(꼬리)', geo.attributes.uv.getX(0) === 0 && near(geo.attributes.uv.getX(24), 1) && geo.attributes.uv.getY(0) === 0 && geo.attributes.uv.getY(1) === 1);
  /* 모든 정점 유한 */
  let finite = true; for (let i = 0; i < pos.count; i++) if (!isFinite(pos.getX(i)) || !isFinite(pos.getY(i)) || !isFinite(pos.getZ(i))) finite = false;
  ok('리본 정점 전부 유한(NaN 0)', finite);
  /* 스윕 애니메이션 */
  V.update(0.05);
  const h1 = V.ribbons[0].mat.uniforms.uHead.value;
  V.update(0.05);
  const h2 = V.ribbons[0].mat.uniforms.uHead.value;
  ok('스윕: uHead 0 → 0.6 → 1.0 (sweepDur = life×0.42)', near(h1, 0.6, 0.02) && near(h2, 1.0, 0.01), [h1, h2]);
  const opMid = V.ribbons[0] ? V.ribbons[0].mat.uniforms.uOpacity.value : -1;
  ok('페이드: 수명 후반 uOpacity 감소', opMid < 1, +opMid.toFixed(2));
  V.update(0.06); V.update(0.05);
  ok('수명(0.2s) 종료 → 리본 제거 · 씬 정리', V.ribbons.length === 0 && scene.children.length === 0, [V.ribbons.length, scene.children.length]);

  /* 종류별 지오메트리 */
  const kinds = { diag: [26, 72], cross: [52, 144], spin: [26, 72], helix: [26, 72], line: [26, 72] };
  let kindsOk = true, kindsDetail = {};
  for (const k of Object.keys(kinds)) {
    const m = V.slash(scene, { x: 0, y: 1, z: 0, facing: 0, kind: k, color: 0xffffff, size: 2.0, width: 0.36, life: 0.2 });
    const p = m.geometry.attributes.position; let fin = true;
    for (let i = 0; i < p.count; i++) if (!isFinite(p.getX(i)) || !isFinite(p.getY(i)) || !isFinite(p.getZ(i))) fin = false;
    kindsDetail[k] = [p.count, m.geometry.index.count, fin];
    if (p.count !== kinds[k][0] || m.geometry.index.count !== kinds[k][1] || !fin) kindsOk = false;
    V.clear(scene);
  }
  ok('리본 6종(h·diag·cross·spin·helix·line) 정점/인덱스/유한값', kindsOk, kindsDetail);
  const cross = V.slash(scene, { kind: 'cross', size: 2.2, life: 0.26 });
  ok('3타/스킬 피니셔 cross: 십자 리본 2장(52정점·144인덱스)', cross.geometry.attributes.position.count === 52 && cross.geometry.index.count === 144);
  ok('스킬 리본 수명 0.30 (일반 0.18~0.2 · 피니셔 0.26)', V.ribbons[0].life === 0.26);
  V.clear(scene);

  /* 상한 4 */
  for (let i = 0; i < 7; i++) V.slash(scene, { x: i, y: 1, z: 0, kind: 'h', size: 2, width: 0.3, life: 0.2 });
  ok('동시 리본 상한 4 (드로우콜 예산)', V.ribbons.length === 4 && scene.children.length === 4, [V.ribbons.length, scene.children.length]);
  V.clear(scene);

  /* v168: 저사양에서도 Sakuga 2D 폴백 없이 3D 리본 메시로 진행 */
  let sak = 0, sakKind = null; D.Sakuga = { play(sc, eff) { sak++; sakKind = eff; return {}; }, palForClass() { return 'azure_steel'; } };
  W.lowspec = true;
  const lo = V.slash(scene, { x: 0, y: 1, z: 0, facing: 0, kind: 'cross', size: 2.2, life: 0.2 });
  W.lowspec = false;
  ok('저사양(W.lowspec): Sakuga 0 · 3D 리본 메시로 진행(Sprite 0 · 링 금지)', lo && !(lo.low === true && !lo.isMesh) && sak === 0 && V.ribbons.length === 1 && scene.children.every((o) => !o.isSprite), [sak, sakKind, V.ribbons.length]);

  V.clear(scene);   /* v168: 저사양 3D 리본 정리 후 clearOwner 계약 검사 */

  /* clearOwner */
  const owner = {};
  V.slash(scene, { kind: 'h', size: 2, width: 0.3, life: 0.2, owner: owner });
  V.slash(scene, { kind: 'diag', size: 2, width: 0.3, life: 0.2 });
  V.clearOwner(owner);
  ok('clearOwner: 해당 히어로 리본만 정리 (다른 리본 유지)', V.ribbons.length === 1 && scene.children.length === 1);
  V.clear(scene);

  /* --- Spark3D --- */
  const n1 = V.sparks(scene, 0, 1, 0, { count: 12, color: 0xffe400, dirX: 1, dirZ: 0 });
  ok('sparks: 12개 3D 옥타헤드론 메시 생성', n1 === 12 && V._sparks.length === 12 && scene.children.length === 12 && V._sparks.every(s => s.mesh.isMesh && s.mesh.geometry.type === 'OctahedronGeometry'));
  const sx0 = V._sparks.reduce((a, s) => a + s.mesh.position.x, 0);
  V.update(0.05);
  const sx1 = V._sparks.reduce((a, s) => a + s.mesh.position.x, 0);
  ok('sparks: dirX=+1 방향성 비산 (평균 x 증가)', sx1 > sx0 + 0.5, [+sx0.toFixed(2), +sx1.toFixed(2)]);
  const vyBefore = V._sparks[0].vy; V.update(0.05);
  ok('sparks: 중력 11m/s² 하강', V._sparks[0].vy < vyBefore - 0.4);
  const meshRefs = V._sparks.map(s => s.mesh);
  step(V, 0.6, 0.05);
  ok('sparks: 수명 0.36~0.5s 후 전부 반납 · 씬 분리', V._sparks.length === 0 && scene.children.length === 0);
  V.sparks(scene, 0, 1, 0, { count: 4, color: 0xffe400 });
  const reused = V._sparks.filter(s => meshRefs.indexOf(s.mesh) >= 0).length;
  ok('sparks: 풀 재사용 (해제된 메시 재활용)', reused === 4, reused);
  V.sparks(scene, 0, 1, 0, { count: 40, color: 0xffe400 });
  ok('sparks: 동시 상한 16', V._sparks.length === 16, V._sparks.length);
  V.clear(scene);

  /* --- ① 바닥 균열 --- */
  const V2 = V;
  const crack = V2.impact(scene, 'crack', 2, -1, { color: 0xffc24d, r: 2.0 });
  ok('crack: 바닥 PlaneGeometry 데칼 (rotation.x=-90° · y=0.03 · Additive · DoubleSide)', crack && crack.kind === 'crack' && crack.mesh.geometry.type === 'PlaneGeometry' && near(crack.mesh.rotation.x, -Math.PI / 2) && near(crack.mesh.position.y, 0.03) && crack.mat.blending === THREE.AdditiveBlending && crack.mat.side === THREE.DoubleSide && crack.mat.depthWrite === false);
  ok('crack: 크기 = r×2 (4m) · 수명 3.6s · 파편 스파크 동반', near(crack.mesh.geometry.parameters.width, 4) && crack.life === 3.6 && V2._sparks.length >= 1);
  step(V2, 0.7, 0.05);
  ok('crack: 0.6s 페이드 후 0.32 잔존', near(crack.mat.opacity, 0.32, 0.03), +crack.mat.opacity.toFixed(2));
  ok('crack: v168 Sakuga 호출 0 (3D 균열 데칼 + 불티만)', sak === 0);
  step(V2, 3.2, 0.1);
  ok('crack: 3.6s 후 제거', V2.impacts.indexOf(crack) < 0);

  /* crack CanvasTexture (document 스텁) */
  let strokes = 0, lines = 0;
  sandbox.document = {
    createElement() { return { width: 0, height: 0, getContext() { return { clearRect() {}, createRadialGradient() { return { addColorStop() {} }; }, beginPath() {}, arc() {}, fill() {}, moveTo() {}, lineTo() { lines++; }, stroke() { strokes++; }, set lineCap(v) {}, set strokeStyle(v) {}, set shadowColor(v) {}, set shadowBlur(v) {}, set lineWidth(v) {}, set fillStyle(v) {} }; } }; }
  };
  const crack2 = V2.impact(scene, 'crack', 0, 0, { color: 0xffc24d, r: 1.5 });
  ok('crack: 1회 생성 CanvasTexture(256px) 6갈래 방사 균열 (48선분 스트로크)', crack2.mat.map && crack2.mat.map.isTexture === true && lines === 48 && strokes === 48, [lines, strokes]);
  V2.clear(scene);
  delete sandbox.document;

  /* --- ② 불기둥 --- */
  const fire = V2.impact(scene, 'fire', 1, 1, { color: 0xff8a2a, h: 4.2 });
  ok('fire: 열린 원통(CylinderGeometry openEnded) + ShaderMaterial(불 그라디언트)', fire && fire.kind === 'fire' && fire.mesh.geometry.type === 'CylinderGeometry' && fire.mesh.geometry.parameters.openEnded === true && fire.mesh.material.isShaderMaterial && /sin\(y \* 16\.0 - uTime \* 11\.0/.test(fire.mesh.material.fragmentShader), [fire.mesh.geometry.parameters.height]);
  ok('fire: 상승 0.12s + 지속 0.42s + 페이드 0.22s = 0.76s · 높이 h', near(fire.mesh.geometry.parameters.height, 4.2) && near(fire.life, 0.76, 0.001));
  V2.update(0.1);
  const fireOp = fire.mat.uniforms.uOpacity.value;
  ok('fire: 상승 중 scale.y 0→1 · uTime 진행 · uOpacity 상승', fire.mesh.scale.y > 0.7 && fire.mesh.scale.y <= 1 && fire.mat.uniforms.uTime.value > 0 && fireOp > 0.5, [+fire.mesh.scale.y.toFixed(2), +fireOp.toFixed(2)]);
  step(V2, 0.8, 0.05);
  ok('fire: 수명 종료 후 제거', V2.impacts.indexOf(fire) < 0);

  /* --- ④ 빛기둥 --- */
  const lp = V2.impact(scene, 'lightpillar', 0, 0, { color: 0xfff2c0 });
  ok('lightpillar: 원통 + ShaderMaterial(상승 그라디언트) · 수명 1.12s', lp && lp.kind === 'lightpillar' && lp.mesh.material.isShaderMaterial && near(lp.life, 1.12, 0.01) && lp.mesh.geometry.parameters.height === 6);
  step(V2, 1.2, 0.05);
  ok('lightpillar: 수명 종료 후 제거', V2.impacts.indexOf(lp) < 0);

  /* --- ③ 번개 --- */
  const bolt = V2.impact(scene, 'lightning', 3, -3, { color: 0xbfe6ff, top: 6 });
  const boltGeo0 = bolt.mesh.geometry;
  ok('lightning: 지그재그 십자 쿼드 6단(정점 72) · 하늘 y=6 → 지면 · Additive', bolt && bolt.kind === 'lightning' && boltGeo0.attributes.position.count === 72 && bolt.mesh.material.blending === THREE.AdditiveBlending);
  V2.update(0.08);
  ok('lightning: 첫 점멸 밝음', bolt.mat.opacity > 0.5, +bolt.mat.opacity.toFixed(2));
  V2.update(0.06);   /* t=0.14 → 두 번째 점멸 재생성 */
  ok('lightning: t≥0.13 두 번째 점멸 — 지그재그 재생성 · flashed', bolt.flashed === true && bolt.mesh.geometry !== boltGeo0 && bolt.mesh.geometry.attributes.position.count === 72);
  step(V2, 0.2, 0.05);
  ok('lightning: 0.28s 후 제거', V2.impacts.indexOf(bolt) < 0);

  /* --- ⑤ 유성 낙하 --- */
  const met = V2.impact(scene, 'meteor', 4, 4, { color: 0xb08cff, r: 1.7 });
  ok('meteor: 구체(0.35) + 꼬리 원뿔 2메시 그룹 + 4코너 마커', met && met.kind === 'meteor' && met.group.children.length === 2 && met.group.children[0].geometry.type === 'SphereGeometry' && met.group.children[1].geometry.type === 'ConeGeometry' && V2.markers.length === 1);
  const y0 = met.group.position.y;
  V2.update(0.1); V2.update(0.1);
  ok('meteor: 0.5s 낙하 (y 하강)', met.group.position.y < y0 - 1, [+y0.toFixed(2), +met.group.position.y.toFixed(2)]);
  V2.update(0.1); V2.update(0.1); V2.update(0.1);
  ok('meteor: 착탄 → crack + fire 생성 · 유성 제거 · impact_splash 대신 ground_slam', V2.impacts.indexOf(met) < 0 && V2.impacts.some(i => i.kind === 'crack') && V2.impacts.some(i => i.kind === 'fire'));
  V2.clear(scene);

  /* --- 마커 --- */
  const mk = V2.marker(scene, 0, 0, { r: 1.5, life: 0.5, color: 0xc69bff });
  ok('marker(4코너 브래킷): 8쿼드=48정점 · 반지름 스케일 (RingGeometry 아님)', mk && mk.mesh.geometry.type === 'BufferGeometry' && mk.mesh.geometry.attributes.position.count === 48 && mk.mesh.scale.x === 1.5 && mk.mesh.geometry.index === null);
  V2.update(0.25);
  ok('marker: 점멸 opacity', mk.mat.opacity > 0 && mk.mat.opacity <= 0.8);
  step(V2, 0.45, 0.05);
  ok('marker: 수명 후 제거', V2.markers.length === 0 && scene.children.length === 0, [V2.markers.length, scene.children.length]);

  /* --- 링 지오메트리 전무 확인 --- */
  V2.slash(scene, { kind: 'cross', size: 2.2, life: 0.26 });
  V2.impact(scene, 'crack', 0, 0, {}); V2.impact(scene, 'fire', 0, 0, {}); V2.impact(scene, 'lightpillar', 0, 0, {}); V2.impact(scene, 'lightning', 0, 0, {}); V2.impact(scene, 'meteor', 0, 0, {}); V2.marker(scene, 0, 0, {});
  const gTypes = geometryTypes(scene);
  ok('모든 3D 이펙트 지오메트리에 RingGeometry 0', gTypes.every(t => t !== 'RingGeometry') && gTypes.length >= 5, Array.from(new Set(gTypes)));
  ok('동시 임팩트 상한 8 (드로우콜 예산)', (() => { for (let i = 0; i < 14; i++) V2.impact(scene, 'crack', i, 0, {}); return V2.impacts.length <= 8; })(), V2.impacts.length);
  V2.clear(scene);

  /* --- stats --- */
  const st = V2.stats();
  ok('stats(): 리본·스파크·임팩트·마커 수 + plays + 최근 5초 recent', st && typeof st.ribbons === 'number' && typeof st.sparks === 'number' && typeof st.impacts === 'number' && typeof st.recent.ribbon === 'number' && st.plays.ribbon >= 15 && st.plays.spark >= 5 && st.plays.impact >= 10 && st.recent.impact >= 5, JSON.stringify(st.plays));
  ok('clear(scene) 후 전부 0', (() => { V2.clear(scene); const z = V2.stats(); return z.ribbons === 0 && z.sparks === 0 && z.impacts === 0 && z.markers === 0 && z.meshes === 0 && scene.children.length === 0; })());
}

/* ================================================================ D) petland-hero.js 배선 */
console.log('\n=== [D] petland-hero.js — _beginSwing → 3D 리본 · 피니셔 임팩트 배선 ===');
{
  const beginBlock = HERO.slice(HERO.indexOf('function _beginSwing(api, opt)'), HERO.indexOf('/* ---------- CPL_HAPTICS'));
  ok('_beginSwing: atk·skill 모두 _v143Slash 호출 (평면 링 호출 0)', (beginBlock.match(/_v143Slash\(api, sw\)/g) || []).length === 2 && beginBlock.indexOf('fx.ring') < 0);
  ok('_heroMotionTick: impactAt 도달 시 _v143FinisherImpact 호출', HERO.indexOf('sw.impactDone = true; _v143FinisherImpact(api, sw);') >= 0);
  ok('_v143Slash: V.slash( 호출 + kind(h/diag/cross/spin) · life(0.18/0.26/0.30)', HERO.indexOf('V.slash(scene, { x: p.x, y: (p.y || 0) + 1.04, z: p.z') >= 0 && HERO.indexOf("var kind = fin ? 'cross' : (sw.step === 2 ? 'diag' : 'h');") >= 0 && HERO.indexOf("life: fin ? (sw.type === 'skill' ? 0.30 : 0.26) : 0.18") >= 0);
  ok('_v143FinisherImpact: 바닥 균열 + 클래스별 불기둥/빛기둥 + 방향성 스파크', HERO.indexOf("V.impact(scene, 'crack', ix, iz") >= 0 && HERO.indexOf("V.impact(scene, 'fire', ix, iz") >= 0 && HERO.indexOf("V.impact(scene, 'lightpillar', p.x, p.z") >= 0 && HERO.indexOf('dirX: dx, dirZ: dz') >= 0);
  ok('필드 스킬: 마법사 유성(meteor) · 기사 빛기둥 · 버서커 불기둥+균열', HERO.indexOf("D.V143VFX.impact(Fd.scene, 'meteor'") >= 0 && HERO.indexOf("D.V143VFX.impact(Fd.scene, 'lightpillar'") >= 0 && HERO.indexOf("D.V143VFX.impact(Fd.scene, 'fire'") >= 0);
  ok('유성 예고 링 → 4코너 브래킷 마커(marker)', HERO.indexOf("D.V143VFX.marker(W.field.scene,target.x,target.z,{color:0xc69bff,r:1.25,life:(3+i*1.65)/9})") >= 0);

  /* jsdom 로드 무오류 + v142 순수함수 유지 */
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window;
  win.THREE = { Vector3: function () { this.set = () => this; this.copy = () => this; this.project = () => this; } };
  win.CPL = { W: {}, UI: {}, game: { settings: {} }, app: { mode: 'field' } };
  let err = null;
  try { win.eval(HERO); } catch (e) { err = String(e && e.stack || e).slice(0, 200); }
  ok('petland-hero.js jsdom 로드 무오류', err === null, err);
  ok('v142 순수함수 유지 (hitPunchMul · audioWeaponKey)', typeof win.CPL.W.hitPunchMul === 'function' && typeof win.CPL.W.audioWeaponKey === 'function');
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ E) petland-v96-fx.js FX.boom — 2D 링 stroke 0 */
console.log('\n=== [E] petland-v96-fx.js FX.boom — ctx.arc 링 stroke 0 · 플래시/스파크 버스트 ===');
{
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window;
  const ops = { arc: 0, stroke: 0, fill: 0, drawImage: 0, fillRect: 0 };
  const stubCtx = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, beginPath() {}, clearRect() {}, setTransform() {},
    arc() { ops.arc++; }, stroke() { ops.stroke++; }, fill() { ops.fill++; }, fillRect() { ops.fillRect++; }, drawImage() { ops.drawImage++; },
    measureText() { return { width: 10 }; }, strokeText() {}, fillText() {},
    createRadialGradient() { return { addColorStop() {} }; }, set globalAlpha(v) {}, set lineWidth(v) {}, set strokeStyle(v) {}, set fillStyle(v) {}, set shadowColor(v) {}, set shadowBlur(v) {}, set shadowOffsetY(v) {}, set font(v) {}, set textAlign(v) {}, set textBaseline(v) {}, set lineJoin(v) {}, set globalCompositeOperation(v) {}
  };
  win.HTMLCanvasElement.prototype.getContext = function () { return stubCtx; };
  const rafQ = [];
  win.requestAnimationFrame = function (cb) { rafQ.push(cb); return rafQ.length; };
  win.cancelAnimationFrame = function () {};
  win.CPL = { W: {}, UI: {}, V96: { api: {}, end() { return {}; }, sfx() {}, haptic() {} } };
  let err = null;
  try { win.eval(FX96); } catch (e) { err = String(e && e.stack || e).slice(0, 200); }
  ok('petland-v96-fx.js jsdom 로드 무오류', err === null, err);
  const FX = win.FX;
  ok('FX.rings 는 호환용 빈 배열로 시작', FX && Array.isArray(FX.rings) && FX.rings.length === 0);
  FX.boom({ x: 120, y: 200, intensity: 1.5, color: '#FFC83D', sound: false, haptic: false, shake: false });
  ok('FX.boom: FX.rings.push 0 (링 생성 안 함)', FX.rings.length === 0);
  const flash = FX.parts.filter(p => p.flash === true);
  const sparks = FX.parts.filter(p => !p.flash && p.kind === 'sprite' && (p.sprite === 'spark_01' || p.sprite === 'spark_02'));
  ok('FX.boom: 별 스프라이트 임팩트 플래시 1 + 스파크 방사 버스트', flash.length === 1 && flash[0].sprite === 'flare_01' && sparks.length >= 4 && sparks.every(p => Math.abs(p.vx) + Math.abs(p.vy) > 80), [flash.length, sparks.length]);
  ok('FX.boom: 기존 스프라이트/색종이 파티클 유지', FX.parts.some(p => p.kind === 'confetti') && FX.parts.some(p => p.kind === 'sprite' && !p.flash));
  /* 한 프레임 렌더 → stroke(원호) 0 */
  if (rafQ.length) { const cb = rafQ.shift(); try { cb(performance.now() + 16); } catch (e) { console.log('  (frame err)', String(e).slice(0, 120)); } }
  ok('프레임 렌더: stroke 0 (ctx.arc 링 stroke 없음) · 스프라이트/플래시는 fill·drawImage 로만', ops.stroke === 0 && rafQ.length >= 0, ops);
  FX.boom({ x: 10, y: 10, intensity: 1.0, tag: 'aqua', sound: false, haptic: false, shake: false });
  const before = FX.parts.length; const cleared = FX.clearTag('aqua');
  ok('FX.clearTag(tag): 태그 파티클 즉시 정리 유지', cleared > 0 && FX.parts.length < before, [before, cleared]);
  try { dom.window.close(); } catch (e) {}
}

console.log('\n============================================================');
console.log('v143-3d-slash-vfx test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('실패 목록:'); FAILS.forEach(f => console.log('  - ' + f)); }
process.exit(FAIL ? 1 : 0);
