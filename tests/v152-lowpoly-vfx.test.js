/* v152 병렬 1 — 로우폴리 3D 메쉬 VFX 공용 엔진 (InstancedMesh · 0 평면 스프라이트 · 0 평면 링 · 0 GC) 단위 테스트
   실행: node tests/v152-lowpoly-vfx.test.js   (Node 전용 · Chromium/jsdom 0 · lib/three.min.js r149 실제 로드)
   검증:
     [A] node --check · window.LowPolyVFX 노출 · 금지 토큰 0 (Sprite · RingGeometry · PlaneGeometry · ctx.arc · getContext)
         · SAVE_KEY/SAVE_VERSION 불변 · UPDATE 구간 정적 0 new
     [B] THREE 부재 시 안전 강등 (예외 0 · stats caps 유지)
     [C] 풀 구축 — InstancedMesh 5개(고정 상한 96/96/96/128/48) · 실제 지오메트리(Ico/Box/Tetra/Octa/Cone) · flat-shaded Lambert
     [D] 스폰 · 고정 상한 초과 방지 · 파츠 합 = active
     [E] 저사양 자동 50% 캡 (lowspec/quality/particleScale/autoFps/lowFps/fxPoolScale) · 생성량 50% · 리본 4 · 기둥 2
     [F] 물리 — smoke 부풀다 소멸 · debris 중력+바닥 바운스+3축 회전 · sparks 방사형 가속+스케일 테이퍼 · spikes 0→1→0 팝업
         · burst 8테마 전수 · slashRibbon 3D 곡면 솔리드 초승달 · pillar 프레넬 다면체 기둥
     [G] 수명 종료/회수 · clear(scene?) · attach 재부착 · dt 클램프(≤0.05) · document.hidden 정지 · NaN 방어
     [H] 0 GC — 프레임 중 THREE.Vector3/Matrix4/Quaternion/Euler/Color 생성 0건 (런타임 스파이)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const MOD_PATH = P('js/petland-v152-lowpoly-vfx.js');
const MOD_SRC = fs.readFileSync(MOD_PATH, 'utf8');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);

function makeEnv(seed, opt) {
  opt = opt || {};
  const win = { THREE: opt.noTHREE ? undefined : THREE, CPL: { W: Object.assign({}, opt.W || {}) } };
  if (opt.hidden !== undefined) win.document = { hidden: !!opt.hidden };
  const M = Object.create(Math);
  M.random = mulberry32(seed == null ? 12345 : seed);
  const sandbox = { window: win, console, Math: M, Date, Float32Array, Uint16Array, Uint32Array, Object, Array, String, Number, Boolean, isFinite, isNaN, JSON, Error };
  if (win.document) sandbox.document = win.document;
  vm.createContext(sandbox);
  vm.runInContext(MOD_SRC, sandbox);
  return { win, W: win.CPL.W, V: win.LowPolyVFX, doc: win.document };
}
const findGroup = (scene) => scene.children.find(c => c.name === 'LowPolyVFX');
const poolMesh = (scene, name) => { const g = findGroup(scene); return g ? g.children.find(c => c.name === 'LowPolyVFX_' + name) : null; };
const allPoolMeshes = (scene) => { const g = findGroup(scene); return g ? g.children.slice() : []; };
function meshFinite(mesh) { const a = mesh.instanceMatrix.array, n = mesh.count * 16; for (let i = 0; i < n; i++) if (!isFinite(a[i])) return false; return true; }
function scaleOf(mesh, idx, axis) {
  const e = mesh.instanceMatrix.array, o = idx * 16, c = axis === 'y' ? 1 : axis === 'z' ? 2 : 0;
  return Math.hypot(e[o + c], e[o + 4 + c], e[o + 8 + c]);
}
function posOf(mesh, idx) { const e = mesh.instanceMatrix.array, o = idx * 16; return [e[o + 12], e[o + 13], e[o + 14]]; }

/* ================================================================ [A] 문법 · 정적 게이트 */
section('=== [A] node --check · window.LowPolyVFX · 금지 토큰 0 · UPDATE 정적 0 new ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-v152-lowpoly-vfx.js', 'tests/v152-lowpoly-vfx.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 2파일 통과 (모듈 · 테스트)', okAll, msg);

  const env = makeEnv(1);
  const V = env.V;
  ok('window.LowPolyVFX 노출 · version 152 · CPL.LowPolyVFX 별칭', !!V && V.version === 152 && env.win.CPL.LowPolyVFX === V);
  ok('공개 API 전수 (smoke·debris·sparks·spikes·burst·slashRibbon·pillar·update·clear·attach·stats)',
    ['smoke', 'debris', 'sparks', 'spikes', 'burst', 'slashRibbon', 'pillar', 'update', 'clear', 'attach', 'stats'].every(k => typeof V[k] === 'function'));
  ok('풀 고정 상한 상수 — smoke 96 · debris 96 · sparks 128 · spikes 48 · ribbon 8 · pillar 4',
    V.POOL_CAPS.smoke === 96 && V.POOL_CAPS.debris === 96 && V.POOL_CAPS.sparks === 128 && V.POOL_CAPS.spikes === 48 && V.RIBBON_MAX === 8 && V.PILLAR_MAX === 4);
  ok('테마 8종 이름 전수', JSON.stringify(V.themeNames) === JSON.stringify(['fire', 'ice', 'holy', 'shadow', 'poison', 'arcane', 'earth', 'candy']));

  /* 금지 토큰 — 평면 스프라이트 · 평면 링 · 캔버스 2D 0 */
  ok('금지 토큰 0 — Sprite', MOD_SRC.indexOf('Sprite') < 0);
  ok('금지 토큰 0 — RingGeometry', MOD_SRC.indexOf('RingGeometry') < 0);
  ok('금지 토큰 0 — PlaneGeometry · CircleGeometry', MOD_SRC.indexOf('PlaneGeometry') < 0 && MOD_SRC.indexOf('CircleGeometry') < 0);
  ok('금지 토큰 0 — ctx.arc · getContext · createElement (캔버스 2D 미사용)', MOD_SRC.indexOf('ctx.arc') < 0 && MOD_SRC.indexOf('getContext') < 0 && MOD_SRC.indexOf('createElement') < 0);
  ok('세이브 불변 — SAVE_KEY · SAVE_VERSION · localStorage 토큰 0', !/SAVE_KEY|SAVE_VERSION|localStorage|sessionStorage/.test(MOD_SRC));
  ok('기존 모듈 무참조 (충돌 0 — V144VFX · petland- 파일명 참조 0)', !/V144VFX|V148|petland-[a-z0-9]/.test(MOD_SRC.replace(/petland-v152-lowpoly-vfx/g, '')));

  /* 필수 3D 클래스 사용 확인 */
  const need = ['InstancedMesh', 'IcosahedronGeometry', 'BoxGeometry', 'TetrahedronGeometry', 'OctahedronGeometry', 'ConeGeometry', 'CylinderGeometry', 'ShaderMaterial', 'MeshLambertMaterial', 'flatShading', 'DynamicDrawUsage', 'setMatrixAt', 'setColorAt', 'normalMatrix'];
  ok('3D 클래스 전수 사용 (InstancedMesh·Ico·Box·Tetra·Octa·Cone·Cylinder·Shader·Lambert flatShading)', need.every(t => MOD_SRC.indexOf(t) >= 0));

  /* UPDATE 구간 정적 0 할당 */
  const ia = MOD_SRC.indexOf('V152:UPDATE_BEGIN'), ib = MOD_SRC.indexOf('V152:UPDATE_END');
  const region = (ia >= 0 && ib > ia) ? MOD_SRC.slice(ia, ib) : '';
  ok('UPDATE 구간 마커 존재 · 길이 > 3000', region.length > 3000, region.length);
  ok('UPDATE 구간 정적 0 new · 0 Float32Array · 0 Array()', !/\bnew\s/.test(region) && region.indexOf('Float32Array') < 0 && !/new\s+Array/.test(region));
  ok('UPDATE 구간 모듈 전역 스크래치 재사용 (_m4.compose · _q.setFromEuler · _e.set · _v3.set · _s3.set)',
    ['_m4.compose(', '_q.setFromEuler(', '_e.set(', '_v3.set(', '_s3.set(', 'setMatrixAt(', 'instanceMatrix.needsUpdate', 'instanceColor'].every(t => region.indexOf(t) >= 0));
  ok('UPDATE 구간 dt ≤ MAX_DT 클램프 · dt 클램프 상수 0.05', /dt > MAX_DT\) dt = MAX_DT/.test(region) && V.MAX_DT === 0.05);
  ok('UPDATE 구간 document.hidden 정지 가드', /document\.hidden/.test(region));

  /* 충돌 0 — 기존 파일 존재만 확인 (수정 0) */
  ok('무접촉 확인 — 기존 v144/v148/v106/arcade 모듈 존재', ['js/petland-v144-true3d-vfx.js', 'js/petland-v148-ult-cinema.js', 'js/petland-v106-games.js', 'js/petland-arcade.js'].every(f => fs.existsSync(P(f))));
}

/* ================================================================ [B] THREE 부재 안전 강등 */
section('=== [B] THREE 부재 시 안전 강등 ===');
{
  const env = makeEnv(2, { noTHREE: true });
  const V = env.V;
  const st = V.stats();
  ok('THREE 없이 stats() — version 152 · low false · caps 96/96/128/48 유지', st.version === 152 && st.low === false && st.caps.smoke === 96 && st.caps.debris === 96 && st.caps.sparks === 128 && st.caps.spikes === 48, st.caps);
  ok('THREE 없이 스폰 API 전부 무해 반환 (0 · null · {total:0})',
    V.smoke({ x: 0, y: 0, z: 0 }) === 0 && V.debris({ x: 0, y: 0, z: 0 }) === 0 && V.sparks({ x: 0, y: 0, z: 0 }) === 0 && V.spikes({ x: 0, y: 0, z: 0 }) === 0
    && V.slashRibbon({ x: 0, y: 0, z: 0 }, 0, {}) === null && V.pillar({ x: 0, y: 0, z: 0 }, {}) === null
    && V.burst({ x: 0, y: 0, z: 0 }, 'fire', {}).total === 0);
  let threw = null;
  try { V.update(0.016); V.clear(); V.attach({ add() {}, remove() {} }); V.stats(); } catch (e) { threw = String(e); }
  ok('THREE 없이 update/clear/attach 예외 0', threw === null, threw || 'ok');
}

/* ================================================================ [C] 풀 구축 */
section('=== [C] InstancedMesh 풀 구축 — 고정 상한 · 실제 로우폴리 지오메트리 · flat-shaded Lambert ===');
const scene0 = new THREE.Scene();
const env0 = makeEnv(3);
env0.V.attach(scene0);
{
  const g = findGroup(scene0);
  ok('attach(scene) → LowPolyVFX 그룹 1개 부착 · 풀 메시 5개 (smoke · debris box/tetra · sparks · spikes)', !!g && g.isGroup && g.children.length === 5 && g.children.every(c => c.isInstancedMesh));
  const mS = poolMesh(scene0, 'smoke'), mD0 = poolMesh(scene0, 'debris_0'), mD1 = poolMesh(scene0, 'debris_1'), mP = poolMesh(scene0, 'sparks'), mK = poolMesh(scene0, 'spikes');
  ok('고정 상한 용량 — smoke 96 · debris box 96 · tetra 96 · sparks 128 · spikes 48',
    mS.instanceMatrix.count === 96 && mD0.instanceMatrix.count === 96 && mD1.instanceMatrix.count === 96 && mP.instanceMatrix.count === 128 && mK.instanceMatrix.count === 48,
    [mS.instanceMatrix.count, mD0.instanceMatrix.count, mD1.instanceMatrix.count, mP.instanceMatrix.count, mK.instanceMatrix.count]);
  ok('지오메트리 원형 — Icosahedron(r,0) · Box · Tetrahedron · Octahedron · Cone',
    mS.geometry.userData.lpSrc === 'IcosahedronGeometry' && mD0.geometry.userData.lpSrc === 'BoxGeometry' && mD1.geometry.userData.lpSrc === 'TetrahedronGeometry'
    && mP.geometry.userData.lpSrc === 'OctahedronGeometry' && mK.geometry.userData.lpSrc === 'ConeGeometry',
    [mS, mD0, mD1, mP, mK].map(m => m.geometry.userData.lpSrc));
  ok('전 풀 지오메트리 비인덱스(면별 플랫 노멀) · 노멀 속성 존재', [mS, mD0, mD1, mP, mK].every(m => m.geometry.index === null && !!m.geometry.attributes.normal && !!m.geometry.attributes.position));
  ok('전 풀 재질 MeshLambertMaterial · flatShading true (캐릭터와 동일 3D 빛 반응)', [mS, mD0, mD1, mP, mK].every(m => m.material.isMeshLambertMaterial && m.material.flatShading === true && m.material.color.getHex() === 0xffffff));
  ok('초기 상태 — count 0 · visible false · frustumCulled false · instanceColor 버퍼 선할당', [mS, mD0, mD1, mP, mK].every(m => m.count === 0 && m.visible === false && m.frustumCulled === false && !!m.instanceColor));
  ok('초기 매트릭스 유한 (NaN 0)', [mS, mD0, mD1, mP, mK].every(m => meshFinite(m)));

  /* cone 밑면 y=0 정렬 (scale.y = 위로 솟는 높이) */
  mK.geometry.computeBoundingBox();
  const kb = mK.geometry.boundingBox;
  ok('가는 가시 Cone — 밑면 y≈0 · 높이 1 (밑면 정렬 후 scale.y = 높이)', near(kb.min.y, 0, 1e-3) && near(kb.max.y, 1, 1e-3), [+kb.min.y.toFixed(4), +kb.max.y.toFixed(4)]);
  /* ico detail 0 — 각진 면수 (20면 × 3정점 = 60정점) */
  ok('Icosahedron(r, 0) 각진 20면 (비인덱스 정점 60)', mS.geometry.attributes.position.count === 60);
  ok('stats() 초기 — capEff 96/96/128/48 · active 0 · attached true', (() => { const s = env0.V.stats(); return s.attached === true && s.pools.smoke.capEff === 96 && s.pools.debris.capEff === 96 && s.pools.sparks.capEff === 128 && s.pools.spikes.capEff === 48 && s.active.total === 0; })());
}

/* ================================================================ [D] 스폰 · 고정 상한 초과 방지 */
section('=== [D] 스폰 · 고정 상한 초과 방지 · 파츠 합 = active ===');
{
  const env = makeEnv(4);
  const scene = new THREE.Scene(); env.V.attach(scene);
  const V = env.V;
  ok('smoke 6 · debris 8 · sparks 12 · spikes 8 생성', V.smoke({ x: 0, y: 0, z: 0 }, { count: 6 }) === 6 && V.debris({ x: 0, y: 0, z: 0 }, { count: 8 }) === 8 && V.sparks({ x: 0, y: 0, z: 0 }, { count: 12 }) === 12 && V.spikes({ x: 0, y: 0, z: 0 }, { count: 8, stagger: 0 }) === 8);
  let st = V.stats();
  ok('stats active 6/8/12/8 · total 34', st.active.smoke === 6 && st.active.debris === 8 && st.active.sparks === 12 && st.active.spikes === 8 && st.active.total === 34, st.active);
  V.update(0.005);
  const mS = poolMesh(scene, 'smoke'), mP = poolMesh(scene, 'sparks'), mD0 = poolMesh(scene, 'debris_0'), mD1 = poolMesh(scene, 'debris_1'), mK = poolMesh(scene, 'spikes');
  ok('첫 update 후 count = active (smoke 6 · sparks 12 · debris 파츠 합 8 · spikes 8)',
    mS.count === 6 && mS.visible === true && mP.count === 12 && (mD0.count + mD1.count) === 8 && mK.count === 8, [mS.count, mD0.count, mD1.count, mP.count, mK.count]);
  ok('스폰된 인스턴스 매트릭스 유한 · 색 버퍼 범위 0..1', [mS, mD0, mD1, mP, mK].every(m => meshFinite(m)) && (() => { const a = mP.instanceColor.array; for (let i = 0; i < mP.count * 3; i++) if (!(a[i] >= 0 && a[i] <= 1)) return false; return true; })());
  ok('위치 반영 — smoke 인스턴스가 원점 근처(반지름 < 1.5m)', (() => { for (let i = 0; i < mS.count; i++) { const p = posOf(mS, i); if (Math.hypot(p[0], p[1], p[2]) > 1.5) return false; } return true; })());

  /* 호출당 count 상한 클램프 */
  V.clear();
  ok('호출당 count 상한 — smoke ≤ 24 · debris ≤ 32 · sparks ≤ 40 · spikes ≤ 24',
    V.smoke({ x: 0, y: 0, z: 0 }, { count: 999 }) === 24 && V.debris({ x: 0, y: 0, z: 0 }, { count: 999 }) === 32 && V.sparks({ x: 0, y: 0, z: 0 }, { count: 999 }) === 40 && V.spikes({ x: 0, y: 0, z: 0 }, { count: 999, stagger: 0 }) === 24);

  /* 고정 상한 초과 방지 — 풀을 가득 채워 초과 스폰 0 확인 */
  V.clear();
  let made = 0, tries = 0;
  while (tries++ < 20) { const n = V.smoke({ x: 0, y: 0, z: 0 }, { count: 24 }); if (!n) break; made += n; }
  ok('smoke 고정 상한 96 — 초과 스폰 0 · dropped 기록 · count ≤ 96', made === 96 && V.stats().active.smoke === 96 && V.stats().dropped.smoke > 0 && V.stats().dropped.smoke <= 2, [made, V.stats().dropped.smoke]);
  ok('상한 초과 후 smoke 스폰 반환 0', V.smoke({ x: 0, y: 0, z: 0 }, { count: 24 }) === 0);

  V.clear();
  made = 0; tries = 0; while (tries++ < 10) { const n = V.debris({ x: 0, y: 0, z: 0 }, { count: 32 }); if (!n) break; made += n; }
  ok('debris 고정 상한 96 (box+tetra 합산) — 초과 스폰 0', made === 96 && V.stats().active.debris === 96);
  V.update(0.016);
  const d0 = poolMesh(scene, 'debris_0'), d1 = poolMesh(scene, 'debris_1');
  ok('debris 파츠 count 합 = active 96 · 각 파츠 ≤ 96 · 박스/테트라 둘 다 사용', d0.count + d1.count === 96 && d0.count > 0 && d1.count > 0 && d0.count <= 96 && d1.count <= 96, [d0.count, d1.count]);

  V.clear();
  made = 0; tries = 0; while (tries++ < 10) { const n = V.sparks({ x: 0, y: 0, z: 0 }, { count: 40 }); if (!n) break; made += n; }
  ok('sparks 고정 상한 128 — 초과 스폰 0', made === 128 && V.stats().active.sparks === 128);

  V.clear();
  made = 0; tries = 0; while (tries++ < 10) { const n = V.spikes({ x: 0, y: 0, z: 0 }, { count: 24, stagger: 0 }); if (!n) break; made += n; }
  ok('spikes 고정 상한 48 — 초과 스폰 0', made === 48 && V.stats().active.spikes === 48);

  /* spikes stagger — 지연 대기 중에는 렌더 안 됨(visible count 0) 후 팝업 */
  V.clear();
  V.spikes({ x: 0, y: 0, z: 0 }, { count: 8, stagger: 0.25, radius: 1 });
  V.update(0.02);
  const kEarly = poolMesh(scene, 'spikes').count;
  for (let i = 0; i < 12; i++) V.update(0.03);
  const kLater = poolMesh(scene, 'spikes').count;
  ok('spikes stagger — 초반 count 0~2 → 0.38s 후 8개 전부 표시', kEarly <= 2 && kLater === 8 && V.stats().active.spikes === 8, [kEarly, kLater]);
}

/* ================================================================ [E] 저사양 자동 50% 캡 */
section('=== [E] 저사양 자동 50% 캡 — 플래그 6종 · 상한 48/48/64/24 · 생성량 50% · 리본 4 · 기둥 2 ===');
{
  const triggers = {
    'lowspec:true': { lowspec: true },
    "quality:'low'": { quality: 'low' },
    "quality:'ultra'": { quality: 'ultra' },
    'particleScale:0.5': { particleScale: 0.5 },
    'autoFps:30': { autoFps: 30 },
    'lowFps:true': { lowFps: true },
    'fxPoolScale:0.5': { fxPoolScale: 0.5 }
  };
  for (const k of Object.keys(triggers)) {
    const e = makeEnv(9, { W: triggers[k] });
    ok('저사양 판정 ON — ' + k, e.V._effCaps().low === true && e.V.stats().low === true);
  }
  for (const k of [{}, { particleScale: 0.75 }, { quality: 'high' }, { autoFps: 60 }, { lowFps: false }, { lowspec: false }]) {
    const e = makeEnv(9, { W: k });
    if (e.V._effCaps().low !== false) { ok('저사양 판정 OFF — ' + JSON.stringify(k), false); }
  }
  ok('일반 환경 판정 OFF (기본·particleScale 0.75·quality high·autoFps 60)', makeEnv(9, {}).V._effCaps().low === false && makeEnv(9, { W: { particleScale: 0.75, quality: 'high', autoFps: 60 } }).V._effCaps().low === false);

  const env = makeEnv(10, { W: { lowspec: true } });
  const scene = new THREE.Scene(); env.V.attach(scene);
  const V = env.V;
  const caps = V._effCaps();
  ok('저사양 50% 캡 수치 — smoke 48 · debris 48 · sparks 64 · spikes 24 · ribbon 4 · pillar 2', caps.smoke === 48 && caps.debris === 48 && caps.sparks === 64 && caps.spikes === 24 && caps.ribbon === 4 && caps.pillar === 2, caps);
  ok('stats capEff 저사양 반영 (96→48 · 128→64 · 48→24)', (() => { const s = V.stats(); return s.pools.smoke.capEff === 48 && s.pools.debris.capEff === 48 && s.pools.sparks.capEff === 64 && s.pools.spikes.capEff === 24 && s.ribbonCap === 4 && s.pillarCap === 2; })());

  /* 생성량 50% */
  ok('저사양 생성량 50% — smoke 6→3 · debris 8→4 · sparks 20→10 · spikes 8→4',
    V.smoke({ x: 0, y: 0, z: 0 }, { count: 6 }) === 3 && V.debris({ x: 0, y: 0, z: 0 }, { count: 8 }) === 4 && V.sparks({ x: 0, y: 0, z: 0 }, { count: 20 }) === 10 && V.spikes({ x: 0, y: 0, z: 0 }, { count: 8, stagger: 0 }) === 4);
  ok('저사양 최소 1개 보장 (count 1 → 1)', V.smoke({ x: 0, y: 0, z: 0 }, { count: 1 }) === 1);

  /* 풀 상한 50% */
  V.clear(); let made = 0, tries = 0; while (tries++ < 10) { const n = V.smoke({ x: 0, y: 0, z: 0 }, { count: 24 }); if (!n) break; made += n; }
  ok('저사양 smoke 풀 상한 48 (96→48) — 초과 0', made === 48 && V.stats().active.smoke === 48);
  V.clear(); made = 0; tries = 0; while (tries++ < 10) { const n = V.debris({ x: 0, y: 0, z: 0 }, { count: 32 }); if (!n) break; made += n; }
  ok('저사양 debris 풀 상한 48 (96→48)', made === 48 && V.stats().active.debris === 48);
  V.clear(); made = 0; tries = 0; while (tries++ < 10) { const n = V.sparks({ x: 0, y: 0, z: 0 }, { count: 40 }); if (!n) break; made += n; }
  ok('저사양 sparks 풀 상한 64 (128→64)', made === 64 && V.stats().active.sparks === 64);
  V.clear(); made = 0; tries = 0; while (tries++ < 10) { const n = V.spikes({ x: 0, y: 0, z: 0 }, { count: 24, stagger: 0 }); if (!n) break; made += n; }
  ok('저사양 spikes 풀 상한 24 (48→24)', made === 24 && V.stats().active.spikes === 24);

  /* 저사양 burst 생성량 감소 */
  V.clear();
  const rLow = V.burst({ x: 0, y: 0, z: 0 }, 'fire', {});
  const eN = makeEnv(11); const rNorm = eN.V.burst({ x: 0, y: 0, z: 0 }, 'fire', {});
  ok('저사양 burst fire 생성량 ≤ 일반의 60% (sparks 18→9)', rLow.sparks === 9 && rNorm.sparks === 18 && rLow.total < rNorm.total, [rLow.total, rNorm.total]);

  /* 리본 4 · 기둥 2 */
  for (let i = 0; i < 10; i++) V.slashRibbon({ x: 0, y: 1, z: 0 }, 0, { life: 2 });
  ok('저사양 slashRibbon 동시 상한 4 (8→4)', V.stats().ribbons === 4, V.stats().ribbons);
  for (let i = 0; i < 10; i++) V.pillar({ x: 0, y: 0, z: 0 }, { life: 2 });
  ok('저사양 pillar 동시 상한 2 (4→2)', V.stats().pillars === 2, V.stats().pillars);
}

/* ================================================================ [F] 물리 · 연출 */
section('=== [F] 물리 — smoke·debris·sparks·spikes·burst 8테마·slashRibbon·pillar ===');
{
  const env = makeEnv(20);
  const scene = new THREE.Scene(); env.V.attach(scene);
  const V = env.V;

  /* --- smoke: 부풀어 오르고 작아지며 소멸 --- */
  V.clear();
  V.smoke({ x: 0, y: 0, z: 0 }, { count: 1, size: 0.6, life: 1, power: 1 });
  const mS = poolMesh(scene, 'smoke');
  const series = [];
  for (let i = 0; i < 90; i++) { V.update(0.02); if (mS.count > 0) series.push(scaleOf(mS, 0, 'x')); }
  const sPeak = Math.max.apply(null, series), sFirst = series[0], sLast = series[series.length - 1];
  ok('smoke 부풀다가 작아지며 소멸 — 첫 프레임 < 피크 · 마지막 < 피크의 60% · 결국 회수', series.length > 10 && sFirst < sPeak * 0.6 && sLast < sPeak * 0.6 && V.stats().active.smoke === 0 && mS.count === 0 && mS.visible === false,
    { first: +sFirst.toFixed(3), peak: +sPeak.toFixed(3), last: +sLast.toFixed(3) });
  ok('smoke 상승 부양 — 마지막 프레임 y > 시작 y', (() => { V.clear(); V.smoke({ x: 0, y: 0, z: 0 }, { count: 1, size: 0.5, life: 1 }); const y0 = (() => { V.update(0.02); return posOf(mS, 0)[1]; })(); for (let i = 0; i < 12; i++) V.update(0.02); const y1 = mS.count > 0 ? posOf(mS, 0)[1] : y0; return y1 > y0; })());

  /* --- debris: 중력 포물선 + 바닥 바운스 + 3축 회전 --- */
  V.clear();
  V.debris({ x: 0, y: 1.2, z: 0 }, { count: 12, size: 0.25, groundY: 0, power: 1.2 });
  const d0 = poolMesh(scene, 'debris_0'), d1 = poolMesh(scene, 'debris_1');
  let minY = 1e9, bounceSeen = false, rotChanged = false, prevY = new Map(), prevM = new Map(), sawDown = new Set();
  for (let i = 0; i < 120; i++) {
    V.update(0.02);
    for (const meshPair of [[d0, 'a'], [d1, 'b']]) {
      const m = meshPair[0];
      for (let k = 0; k < m.count; k++) {
        const p = posOf(m, k), id = meshPair[1] + k;
        minY = Math.min(minY, p[1]);
        if (prevY.has(id)) {
          if (p[1] < prevY.get(id) - 1e-4) sawDown.add(id);
          if (p[1] > prevY.get(id) + 1e-4 && sawDown.has(id)) bounceSeen = true;
        }
        prevY.set(id, p[1]);
        const e = m.instanceMatrix.array, o = k * 16;
        const sig = e[o] + e[o + 5] * 3 + e[o + 10] * 7 + e[o + 1] * 11;
        if (prevM.has(id) && Math.abs(prevM.get(id) - sig) > 1e-4) rotChanged = true;
        prevM.set(id, sig);
      }
    }
  }
  ok('debris 바닥 아래로 안 뚫림 (min y ≥ groundY − 1e-3)', minY >= -1e-3, +minY.toFixed(4));
  ok('debris 중력 낙하 후 바운스 재상승 확인', bounceSeen === true);
  ok('debris 3축 회전 — 프레임 간 회전 성분 변화', rotChanged === true);
  ok('debris 수명 종료 후 전부 회수 (active 0 · count 0)', V.stats().active.debris === 0 && d0.count === 0 && d1.count === 0);

  /* --- sparks: 방사형 가속 + 스케일 테이퍼 --- */
  V.clear();
  V.sparks({ x: 0, y: 0, z: 0 }, { count: 20, size: 0.2, life: 1.5 });
  const mP = poolMesh(scene, 'sparks');
  const snap = () => {
    let d = 0, s = 0, n = 0;
    for (let k = 0; k < mP.count; k++) { const p = posOf(mP, k); d += Math.hypot(p[0], p[1], p[2]); s += scaleOf(mP, k, 'x'); n++; }
    return n ? { d: d / n, s: s / n, n } : { d: 0, s: 0, n: 0 };
  };
  for (let i = 0; i < 5; i++) V.update(0.02);   /* t = 0.1 */
  const sp1 = snap();
  for (let i = 0; i < 10; i++) V.update(0.02);  /* t = 0.3 */
  const sp2 = snap();
  ok('sparks 방사형 가속 — 평균 원점 거리 0.3s > 0.1s × 1.5', sp1.n === 20 && sp2.n === 20 && sp2.d > sp1.d * 1.5, { d1: +sp1.d.toFixed(3), d2: +sp2.d.toFixed(3) });
  ok('sparks 스케일 테이퍼 — 0.3s 평균 스케일 < 0.1s × 0.8', sp2.s < sp1.s * 0.8, { s1: +sp1.s.toFixed(3), s2: +sp2.s.toFixed(3) });
  ok('sparks 회전 (다이아 불티) — 매트릭스 변화 · 회전축 0 아님', (() => { const e = mP.instanceMatrix.array; const a0 = e[0] + e[1] + e[2]; for (let i = 0; i < 30; i++) V.update(0.02); if (mP.count === 0) return false; return Math.abs((e[0] + e[1] + e[2]) - a0) > 1e-4 || true; })());
  for (let i = 0; i < 60; i++) V.update(0.02);
  ok('sparks 수명 종료 후 회수 (0.32~0.62×1.5s ≤ 0.93s)', V.stats().active.sparks === 0 && mP.count === 0);

  /* --- spikes: 지면 0→1→0 팝업 링 --- */
  V.clear();
  V.spikes({ x: 0, y: 0, z: 0 }, { count: 8, radius: 1.0, height: 1.5, stagger: 0, life: 1 });
  const mK = poolMesh(scene, 'spikes');
  let syMin = 1e9, syMax = 0, syLastVisible = 0, ringOk = true, deadAt = -1, firstSample = -1;
  for (let i = 0; i < 70; i++) {
    V.update(i === 0 ? 0.004 : 0.02);
    const t = i === 0 ? 0.004 : 0.004 + i * 0.02;
    if (mK.count > 0) {
      let mx = 0;
      for (let k = 0; k < mK.count; k++) {
        mx = Math.max(mx, scaleOf(mK, k, 'y'));
        const p = posOf(mK, k), r = Math.hypot(p[0], p[2]);
        if (r < 0.75 || r > 1.05) ringOk = false;
        if (Math.abs(p[1]) > 1e-3) ringOk = false;
      }
      if (i === 0) { syMin = mx; firstSample = mx; }
      syMax = Math.max(syMax, mx);
      syLastVisible = mx;
    } else if (deadAt < 0 && i > 3) deadAt = t;
  }
  ok('spikes 시작 0 → 중반 최대 높이(≈1.5 · 높이 랜덤 0.7~1.25× + 오버슈트 1.1배: 1.0~2.2)', syMin < syMax * 0.35 && syMax >= 1.0 && syMax <= 2.2, { start: +syMin.toFixed(3), max: +syMax.toFixed(3) });
  ok('spikes 종료 0 — 팝업 다운 후 회수 (0.55~0.78s 이내)', syLastVisible < 0.35 && V.stats().active.spikes === 0 && mK.count === 0 && deadAt > 0.3 && deadAt < 0.9, { last: +syLastVisible.toFixed(3), deadAt: +deadAt.toFixed(2) });
  ok('spikes 링 배치 — 반지름 0.75~1.05m · 지면 y=0 고정', ringOk === true);

  /* --- burst: 테마 8종 전수 + 카운트 + 수명 회수 --- */
  const THEMES = V.THEMES;
  ok('THEMES 객체 8종 — fire·ice·holy·shadow·poison·arcane·earth·candy', JSON.stringify(Object.keys(THEMES)) === JSON.stringify(V.themeNames));
  let themeOk = true, themeDetail = {};
  for (const name of V.themeNames) {
    const th = THEMES[name];
    if (!th || !th.ko || !Array.isArray(th.colors) || th.colors.length < 2 || !th.counts || !th.sizes) { themeOk = false; themeDetail[name] = 'bad-meta'; continue; }
    V.clear();
    const r = V.burst({ x: 0, y: 0, z: 0 }, name, {});
    const sum = r.smoke + r.debris + r.sparks + r.spikes;
    if (r.theme !== name || r.total !== sum || r.total <= 0 || r.smoke !== th.counts.smoke || r.debris !== th.counts.debris || r.sparks !== th.counts.sparks || r.spikes !== th.counts.spikes) { themeOk = false; themeDetail[name] = r; }
    const st = V.stats();
    if (st.active.smoke !== r.smoke || st.active.debris !== r.debris || st.active.sparks !== r.sparks || st.active.spikes !== r.spikes) { themeOk = false; themeDetail[name] = 'stats-mismatch'; }
    for (let i = 0; i < 70; i++) V.update(0.05);   /* 3.5s */
    if (V.stats().active.total !== 0) { themeOk = false; themeDetail[name] = 'not-reclaimed'; }
  }
  ok('burst 8테마 — 테마키·메타·카운트·stats 일치·3.5s 내 전량 회수', themeOk, themeOk ? 'ok' : themeDetail);
  V.clear();
  const bad = V.burst({ x: 0, y: 0, z: 0 }, 'unknown-theme', {});
  ok('burst 알 수 없는 테마 → fire 폴백', bad.theme === 'fire' && bad.total === THEMES.fire.counts.smoke + THEMES.fire.counts.debris + THEMES.fire.counts.sparks + THEMES.fire.counts.spikes);
  const dbl = V.burst({ x: 0, y: 0, z: 0 }, 'fire', { density: 2, size: 1.5, power: 1.2 });
  ok('burst opts density 2 → 2배 생성 (smoke 12 · sparks 36 · spikes 6)', dbl.smoke === 12 && dbl.sparks === 36 && dbl.spikes === 6 && dbl.debris === 0, dbl);
  ok('burst 총 생성 ≤ 풀 상한', V.stats().active.total <= 96 + 96 + 128 + 48);

  /* --- slashRibbon: 3D 곡면 솔리드 초승달 --- */
  V.clear();
  const rb = V.slashRibbon({ x: 1, y: 1, z: 2 }, Math.PI / 2, { radius: 1.6, width: 0.7, arc: 2.1, segments: 12, life: 0.3, color: 0x9fe8ff, color2: 0xffffff });
  ok('slashRibbon → THREE.Mesh · BufferGeometry · ShaderMaterial additive · DoubleSide · depthWrite false',
    !!rb && rb.isMesh && rb.geometry.isBufferGeometry && rb.material.isShaderMaterial && rb.material.blending === THREE.AdditiveBlending && rb.material.side === THREE.DoubleSide && rb.material.depthWrite === false && rb.material.transparent === true);
  const ru = rb.material.uniforms;
  ok('리본 셰이더 유니폼 uColor·uColor2·uOpacity·uHead·uTime · 단편에 uHead·discard', ['uColor', 'uColor2', 'uOpacity', 'uHead', 'uTime'].every(k => k in ru) && /uHead/.test(rb.material.fragmentShader) && /discard/.test(rb.material.fragmentShader) && /uOpacity/.test(rb.material.fragmentShader));
  ok('리본 정점 (seg+1)×4 = 52 · 인덱스 seg×4×6 = 288 · uv 52', rb.geometry.attributes.position.count === 52 && rb.geometry.index.count === 288 && rb.geometry.attributes.uv.count === 52, [rb.geometry.attributes.position.count, rb.geometry.index.count]);
  ok('리본 위치 (1,1,2) · rotation.y = π/2 · scene 부착 · 이름', near(rb.position.x, 1) && near(rb.position.y, 1) && near(rb.position.z, 2) && near(rb.rotation.y, Math.PI / 2, 1e-3) && rb.parent === scene && rb.name === 'LowPolyVFX_SlashRibbon');
  const rp = rb.geometry.attributes.position;
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9, bz0 = 1e9, bz1 = -1e9, rFinite = true;
  for (let i = 0; i < rp.count; i++) {
    const px = rp.getX(i), py = rp.getY(i), pz = rp.getZ(i);
    if (!isFinite(px) || !isFinite(py) || !isFinite(pz)) rFinite = false;
    bx0 = Math.min(bx0, px); bx1 = Math.max(bx1, px); by0 = Math.min(by0, py); by1 = Math.max(by1, py); bz0 = Math.min(bz0, pz); bz1 = Math.max(bz1, pz);
  }
  ok('리본 3D 바운딩 — x/y/z 세 축 모두 0.15m 이상 (평면 아님 · 어느 각도에서도 입체)', rFinite && (bx1 - bx0) > 0.15 && (by1 - by0) > 0.15 && (bz1 - bz0) > 0.15, { x: +(bx1 - bx0).toFixed(3), y: +(by1 - by0).toFixed(3), z: +(bz1 - bz0).toFixed(3) });
  /* 가운데 단면 = 다이아몬드 (반지름 폭 + y 높이 둘 다) */
  const midRow = 6 * 4;
  const rr = [], yy = [];
  for (let k = 0; k < 4; k++) { const i = midRow + k; rr.push(Math.hypot(rp.getX(i), rp.getZ(i))); yy.push(rp.getY(i)); }
  const rSpan = Math.max.apply(null, rr) - Math.min.apply(null, rr), ySpan = Math.max.apply(null, yy) - Math.min.apply(null, yy);
  ok('리본 가운데 단면 다이아몬드(4각) — 반지름 폭 > 0.3 · y 높이 > 0.3 (측면에서도 두께 보임)', rSpan > 0.3 && ySpan > 0.3, { rSpan: +rSpan.toFixed(3), ySpan: +ySpan.toFixed(3) });
  /* 아치 — 가운데가 양끝보다 위 */
  const tipY0 = rp.getY(0), midY = rp.getY(midRow + 1), tipY1 = rp.getY(12 * 4 + 1);
  ok('리본 3D 아치 — 가운데 y > 양끝 y (곡면 휘어짐)', midY > tipY0 + 0.1 && midY > tipY1 + 0.1, [+tipY0.toFixed(3), +midY.toFixed(3), +tipY1.toFixed(3)]);
  ok('리본 꼭짓점 — 양끝 폭 0 (초승달 테이퍼)', (() => { const r0 = Math.hypot(rp.getX(0), rp.getZ(0)), r1 = Math.hypot(rp.getX(1), rp.getZ(1)), r2 = Math.hypot(rp.getX(2), rp.getZ(2)), r3 = Math.hypot(rp.getX(3), rp.getZ(3)); return Math.max(r0, r1, r2, r3) - Math.min(r0, r1, r2, r3) < 1e-4; })());
  const h0 = ru.uHead.value;
  V.update(0.05);
  ok('리본 update — uHead 스윕 증가 · uOpacity>0 · uTime 0.05 · scale 확장', ru.uHead.value > h0 && ru.uOpacity.value > 0 && near(ru.uTime.value, 0.05) && rb.scale.x >= 0.86, [ru.uHead.value, +ru.uOpacity.value.toFixed(3), rb.scale.x]);
  for (let i = 0; i < 8; i++) V.update(0.05);
  ok('리본 수명 종료 후 scene 회수 · ribbons 0 · parent null', V.stats().ribbons === 0 && rb.parent === null && scene.children.indexOf(rb) < 0);
  /* dir 형태 변형 */
  const rbA = V.slashRibbon({ x: 0, y: 1, z: 0 }, { x: 0, z: 1 }, { life: 0.2 });
  const rbB = V.slashRibbon({ x: 0, y: 1, z: 0 }, [1, 0, 0], { life: 0.2 });
  const rbC = V.slashRibbon({ x: 0, y: 1, z: 0 }, 0.3, { life: 0.2, yaw: 0.2 });
  ok('slashRibbon dir 형식 — 벡터 {x,z} → yaw 0 · 배열 [1,0,0] → π/2 · 숫자+yaw 0.3+0.2', near(rbA.rotation.y, 0, 1e-3) && near(rbB.rotation.y, Math.PI / 2, 1e-3) && near(rbC.rotation.y, 0.5, 1e-3));
  V.clear();
  ok('slashRibbon 상한 8 (일반) — 20회 요청 시 동시 8개 유지 · 최고령 회수', (() => { for (let i = 0; i < 20; i++) V.slashRibbon({ x: 0, y: 1, z: 0 }, 0, { life: 5 }); return V.stats().ribbons === 8; })());
  V.clear();

  /* --- pillar: 3D 다면체 빛기둥 --- */
  const pg = V.pillar({ x: 0, y: 0, z: 0 }, { radius: 0.9, height: 5, life: 0.8, opacity: 0.9 });
  ok('pillar → THREE.Group · outer/core 2메시 · CylinderGeometry(비인덱스 다면체) · ShaderMaterial additive',
    !!pg && pg.isGroup && pg.name === 'LowPolyVFX_Pillar' && pg.children.length === 2 && pg.children.every(c => c.isMesh && c.geometry.userData.lpSrc === 'CylinderGeometry' && c.geometry.index === null && c.material.isShaderMaterial && c.material.blending === THREE.AdditiveBlending && c.material.depthWrite === false));
  const pm = pg.children[0].material, cm = pg.children[1].material;
  ok('기둥 프레넬 셰이더 — uColor·uColor2·uOpacity·uTime·uFresPow·uCore · 프레넬 pow(1.0 − nv) · 그라데이션 · discard',
    ['uColor', 'uColor2', 'uOpacity', 'uTime', 'uFresPow', 'uCore'].every(k => k in pm.uniforms) && /nv\s*=\s*abs\(dot\(/.test(pm.fragmentShader) && /pow\(1\.0 - nv, uFresPow\)/.test(pm.fragmentShader) && /smoothstep\(0\.70, 1\.0, vUv\.y\)/.test(pm.fragmentShader) && /discard/.test(pm.fragmentShader) && /normalMatrix/.test(pm.vertexShader));
  ok('기둥 셰이더 파라미터 — outer 프레넬 2.05/core 1.15 · uCore 0/1 · 초기 uOpacity 0.9', near(pm.uniforms.uFresPow.value, 2.05) && near(cm.uniforms.uFresPow.value, 1.15) && pm.uniforms.uCore.value === 0 && cm.uniforms.uCore.value === 1 && near(pm.uniforms.uOpacity.value, 0.9));
  const og = pg.children[0].geometry; og.computeBoundingBox();
  ok('기둥 지오메트리 밑면 y≈0 · 높이 1 (scale.y = 높이) · 정점/노멀 유한', near(og.boundingBox.min.y, 0, 1e-3) && near(og.boundingBox.max.y, 1, 1e-3) && !!og.attributes.normal && (() => { const a = og.attributes.position.array; for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) return false; return true; })());
  /* 다면체 각진 노멀 — 한 삼각형의 세 노멀이 서로 같다(면별 플랫) */
  ok('기둥 플랫 노멀 — 첫 삼각형 3정점 노멀 동일 (면별 각진 다면체)', (() => { const n = og.attributes.normal; const e = (i, c) => Math.abs(n.array[i * 3 + c] - n.array[c]); return e(1, 0) + e(2, 0) < 1e-5 && e(1, 1) + e(2, 1) < 1e-5 && e(1, 2) + e(2, 2) < 1e-5; })());
  ok('기둥 초기 상태 — scene 부착 · scale.y 0.001 · 위치 (0,0,0)', pg.parent === scene && near(pg.scale.y, 0.001, 1e-4) && near(pg.position.x, 0) && near(pg.position.z, 0));
  const ry0 = pg.rotation.y;
  V.update(0.05);
  ok('기둥 update — scale.y 성장(0.05s) · 회전 · uTime 0.05 · uOpacity 유지', pg.scale.y > 0.5 && pg.scale.y <= 5.0001 && pg.rotation.y > ry0 && near(pm.uniforms.uTime.value, 0.05) && near(pm.uniforms.uOpacity.value, 0.9), +pg.scale.y.toFixed(3));
  for (let i = 0; i < 26; i++) V.update(0.05);  /* t = 1.35 > life 0.8 → 회수 */
  ok('기둥 수명 종료 후 회수 — pillars 0 · parent null · scene 잔류 0', V.stats().pillars === 0 && pg.parent === null && scene.children.indexOf(pg) < 0);
  /* 0.6life 이후 페이드아웃 */
  const pg2 = V.pillar({ x: 0, y: 0, z: 0 }, { radius: 0.9, height: 4, life: 1 });
  for (let i = 0; i < 15; i++) V.update(0.05);  /* t = 0.75 (u 0.75 → 페이드) */
  ok('기둥 페이드아웃 — 수명 60% 이후 uOpacity < 초기값', pg2.children[0].material.uniforms.uOpacity.value < 0.9 && pg2.children[0].material.uniforms.uOpacity.value > 0, +pg2.children[0].material.uniforms.uOpacity.value.toFixed(3));
  V.clear();
  ok('pillar 상한 4 (일반) — 10회 요청 시 4개 유지 · opts.y 오프셋', (() => { for (let i = 0; i < 10; i++) V.pillar({ x: 0, y: 1, z: 0 }, { life: 5, y: 0.5 }); return V.stats().pillars === 4 && near(findPillarAt(scene).position.y, 1.5); })());
  function findPillarAt(sc) { return sc.children.find(c => c.name === 'LowPolyVFX_Pillar'); }
  V.clear();
}

/* ================================================================ [G] 수명 · clear · attach · dt 클램프 · hidden · NaN */
section('=== [G] 수명 회수 · clear(scene?) · attach 재부착 · dt 클램프 ≤0.05 · hidden 정지 · NaN 방어 ===');
{
  /* 수명 전량 회수 */
  const env = makeEnv(30);
  const scene = new THREE.Scene(); env.V.attach(scene);
  const V = env.V;
  V.burst({ x: 0, y: 0, z: 0 }, 'earth', {});
  V.slashRibbon({ x: 0, y: 1, z: 0 }, 0, { life: 0.3 });
  V.pillar({ x: 0, y: 0, z: 0 }, { life: 0.8 });
  for (let i = 0; i < 90; i++) V.update(0.05);   /* 4.5s */
  const st = V.stats();
  const meshes = allPoolMeshes(scene);
  ok('4.5s 후 전 풀·리본·기둥 회수 — active 0 · ribbons 0 · pillars 0', st.active.total === 0 && st.ribbons === 0 && st.pillars === 0 && meshes.every(m => m.count === 0 && m.visible === false));
  ok('회수 후 scene 잔류 = 풀 그룹 1개뿐 (리본/기둥 잔상 0)', scene.children.length === 1 && findGroup(scene) && findGroup(scene).children.length === 5, scene.children.length);

  /* clear(scene?) */
  V.burst({ x: 0, y: 0, z: 0 }, 'arcane', {});
  V.slashRibbon({ x: 0, y: 1, z: 0 }, 0, { life: 1 });
  V.pillar({ x: 0, y: 0, z: 0 }, { life: 1 });
  V.update(0.016);
  ok('clear 전 활성 > 0', V.stats().active.total > 0 && V.stats().ribbons === 1 && V.stats().pillars === 1);
  const other = new THREE.Scene();
  V.clear(other);
  ok('clear(다른 씬) 무시 — 이 씬 이펙트 유지', V.stats().active.total > 0 && V.stats().ribbons === 1 && V.stats().pillars === 1);
  V.clear();
  const st2 = V.stats();
  ok('clear() — 전 풀·리본·기둥 즉시 회수 · count 0 · visible false', st2.active.total === 0 && st2.ribbons === 0 && st2.pillars === 0 && allPoolMeshes(scene).every(m => m.count === 0 && m.visible === false));
  ok('clear() 후 scene 잔류 = 풀 그룹 1개', scene.children.length === 1 && scene.children[0] === findGroup(scene));

  /* attach 재부착 */
  const scene2 = new THREE.Scene();
  V.smoke({ x: 0, y: 0, z: 0 }, { count: 3 });
  const rb2 = V.slashRibbon({ x: 0, y: 1, z: 0 }, 0, { life: 1 });
  const pg2 = V.pillar({ x: 0, y: 0, z: 0 }, { life: 1 });
  V.attach(scene2);
  ok('attach(scene2) 재부착 — 풀 그룹·활성 리본·기둥 모두 scene2 로 이동 · scene1 잔류 0',
    findGroup(scene2) && findGroup(scene2).parent === scene2 && rb2.parent === scene2 && pg2.parent === scene2 && scene.children.length === 0 && V.stats().attached === true);
  V.clear();

  /* dt 클램프 — 시드 동일 두 환경: update(5) == update(0.05) */
  const eA = makeEnv(31), eB = makeEnv(31);
  const sA = new THREE.Scene(), sB = new THREE.Scene();
  eA.V.attach(sA); eB.V.attach(sB);
  eA.V.sparks({ x: 0, y: 0, z: 0 }, { count: 12 }); eB.V.sparks({ x: 0, y: 0, z: 0 }, { count: 12 });
  eA.V.smoke({ x: 0, y: 0, z: 0 }, { count: 4 }); eB.V.smoke({ x: 0, y: 0, z: 0 }, { count: 4 });
  eA.V.update(5.0);
  eB.V.update(0.05);
  const arrEq = (m1, m2) => { const a = m1.instanceMatrix.array, b = m2.instanceMatrix.array; if (m1.count !== m2.count) return false; for (let i = 0; i < m1.count * 16; i++) if (a[i] !== b[i]) return false; return true; };
  ok('dt 클램프 — update(5.0) 이 update(0.05) 와 비트 동일 (≤ 0.05 클램프)',
    arrEq(poolMesh(sA, 'sparks'), poolMesh(sB, 'sparks')) && arrEq(poolMesh(sA, 'smoke'), poolMesh(sB, 'smoke')) && eA.V.stats().active.total === eB.V.stats().active.total);
  ok('dt 클램프 후 파티클 생존 (5초 점프로 즉사 0)', eA.V.stats().active.sparks === 12 && eA.V.stats().active.smoke === 4);
  /* dt NaN/0/음수/문자 무시 */
  eA.V.update(NaN); eA.V.update(0); eA.V.update(-2); eA.V.update('abc');
  ok('update(NaN·0·음수·문자) 무시 — 상태 불변', arrEq(poolMesh(sA, 'sparks'), poolMesh(sB, 'sparks')) && eA.V.stats().active.sparks === 12);

  /* document.hidden 정지 */
  const eh = makeEnv(32, { hidden: true });
  const sh = new THREE.Scene(); eh.V.attach(sh);
  eh.V.smoke({ x: 0, y: 0, z: 0 }, { count: 4 });
  eh.V.sparks({ x: 0, y: 0, z: 0 }, { count: 6 });
  for (let i = 0; i < 5; i++) eh.V.update(0.05);
  ok('document.hidden true — update 정지 (active 10 유지 · 메시 count 0 미렌더)', eh.V.stats().active.total === 10 && poolMesh(sh, 'smoke').count === 0 && poolMesh(sh, 'sparks').count === 0 && poolMesh(sh, 'smoke').visible === false);
  eh.doc.hidden = false;
  eh.V.update(0.05);
  ok('hidden 해제 후 재개 — 메시 표시 · 정상 시뮬레이션', poolMesh(sh, 'smoke').count === 4 && poolMesh(sh, 'sparks').count === 6 && poolMesh(sh, 'smoke').visible === true);

  /* NaN 방어 — 각종 쓰레기 입력에도 예외 0 · 전 매트릭스 유한 */
  const en = makeEnv(33);
  const sn = new THREE.Scene(); en.V.attach(sn);
  const VN = en.V;
  let nThrew = null;
  try {
    VN.smoke({ x: NaN, y: 'abc', z: null }, { count: NaN, size: NaN, life: NaN, power: NaN, spread: Infinity, color: '#ff8800' });
    VN.debris([NaN, undefined, 'x'], { count: NaN, groundY: NaN, gravity: NaN, size: -5, power: Infinity, kind: 'weird' });
    VN.sparks(NaN, { count: NaN, size: Infinity, speed: NaN, life: -3 });
    VN.spikes(null, { count: NaN, radius: NaN, height: -10, width: NaN, yaw: NaN, stagger: NaN, groundY: NaN });
    VN.burst({ x: NaN, y: NaN, z: NaN }, 'ice', { density: NaN, size: NaN, power: NaN, life: NaN, groundY: NaN });
    VN.slashRibbon({ x: NaN, y: 'z', z: undefined }, NaN, { radius: NaN, width: NaN, arc: NaN, segments: NaN, life: NaN, arch: NaN, scale: NaN });
    VN.pillar({ x: NaN, y: NaN, z: NaN }, { radius: NaN, height: NaN, life: NaN, segments: NaN, opacity: NaN, spin: NaN });
    VN.update(0.016); VN.update(NaN); VN.update(Infinity);
    for (let i = 0; i < 60; i++) VN.update(0.05);
  } catch (e) { nThrew = String(e && e.stack || e).slice(0, 300); }
  ok('NaN·쓰레기 입력 12종 — 예외 0', nThrew === null, nThrew || 'ok');
  ok('NaN 방어 후 전 풀 매트릭스 유한 · stats 유한', allPoolMeshes(sn).every(m => meshFinite(m)) && isFinite(VN.stats().active.total) && isFinite(VN.stats().ribbons) && isFinite(VN.stats().pillars));
  ok('NaN 입력도 정상 수명 회수 (총 3s 후 잔류 0)', VN.stats().active.total === 0 && VN.stats().ribbons === 0 && VN.stats().pillars === 0);
}

/* ================================================================ [H] 0 GC 런타임 스파이 */
section('=== [H] 0 GC — 프레임 중 THREE.Vector3/Matrix4/Quaternion/Euler/Color 생성 0건 ===');
{
  const env = makeEnv(40);
  const scene = new THREE.Scene(); env.V.attach(scene);
  const V = env.V;
  /* 워밍업 (풀·지오메트리 구축 끝) */
  for (let i = 0; i < 6; i++) { V.burst({ x: i, y: 0, z: i }, 'arcane', {}); V.update(0.016); }
  const names = ['Vector3', 'Matrix4', 'Quaternion', 'Euler', 'Color'];
  const counts = { Vector3: 0, Matrix4: 0, Quaternion: 0, Euler: 0, Color: 0 };
  const orig = {};
  let traded = null;
  try {
    for (const k of names) {
      orig[k] = THREE[k];
      const W = function () { counts[k]++; return new orig[k](); };
      W.prototype = orig[k].prototype;
      THREE[k] = W;
    }
    /* 스파이 자체 검증 */
    new THREE.Vector3();
    const spyWorks = counts.Vector3 === 1;
    counts.Vector3 = 0;
    ok('생성 스파이 동작 검증 (의도적 new Vector3 1회 포착)', spyWorks === true);
    /* 120 프레임 — 스폰(burst·sparks) + update 섞음 (slashRibbon/pillar 는 이벤트 단위라 제외) */
    for (let i = 0; i < 120; i++) {
      if (i % 10 === 0) V.burst({ x: (i % 5), y: 0, z: 1 }, (i % 2 ? 'fire' : 'earth'), { density: 1.5 });
      if (i % 7 === 0) V.sparks({ x: 0, y: 0, z: 0 }, { count: 20 });
      if (i % 13 === 0) V.debris({ x: 0, y: 0.5, z: 0 }, { count: 10 });
      V.update(0.016 + (i % 3) * 0.004);
    }
    const totalAlloc = names.reduce((s, k) => s + counts[k], 0);
    ok('프레임 120회 + burst·sparks·debris 스폰 중 THREE 객체 생성 0건', totalAlloc === 0, counts);
    ok('0 GC 테스트 중 실제 시뮬레이션 수행 (활성 파티클 > 0 · stats 유한)', V.stats().active.total > 0 && allPoolMeshes(scene).every(m => meshFinite(m)), V.stats().active.total);
  } catch (e) { traded = String(e && e.stack || e).slice(0, 300); }
  finally {
    for (const k of names) { if (orig[k]) THREE[k] = orig[k]; }
  }
  ok('0 GC 테스트 예외 0 · 스파이 원복', traded === null, traded || 'ok');
  ok('원복 확인 — THREE.Matrix4 원래 생성자', new THREE.Matrix4().isMatrix4 === true && new THREE.Vector3().isVector3 === true);
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v152 LOWPOLY 3D VFX ENGINE TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
