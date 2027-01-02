/* v149 병렬 5 — 채찍·번개·얼음창 2D 아이콘 공중 스프라이트 전면 제거 & True-3D 궤적 (#66252)
   실행: node tests/v149-whip-3d-vfx.test.js   (Node + jsdom + lib/three.min.js r149 · 실제 js/petland-v101.js · petland-v143-vfx.js · petland-v144-true3d-vfx.js 로드)
   검증:
   A. node --check (petland-v101.js · petland-arcade.js) · 정적 게이트
      — v101 무기 2D 아이콘(survival-aqua .webp) 0 · 3D 풀(boltPool·axePool·spinOrbs) 숨김 0 · 음식 픽업만 유지
      — arcade.js 배선: svWhipLash 훅 · 번개 체인 좌표(fx,fz) · 얼음창·단검 projMesh 상자 생략(_v149NoBox)
      — SAVE_KEY/SAVE_VERSION 불변 · 무접촉 파일 무변경
   B. 실제 v101 실동작 (V143VFX · V144VFX 실모듈):
      1) 채찍 3D 리본 — ShaderMaterial additive · 30정점/84인덱스 · 뻗는 방향 길이 = len · 가로 곡선 · 뱅크 3D 두께
         · 0.09s 스트레치 → 끝단 금빛 스냅 스파크(사면체 파편+방향성 옥타헤드론) · 0.22s 수명 후 풀 회수 · 풀 재사용
      2) 번개 사슬 — 체인 링크마다 CPL_V144_LightningStrip (fx,fz)→(x,z) · 같은 zap 1회만 · V144VFX.update 로 소멸
      3) 얼음창·단검 — CPL.V144VFX 3D 무기 배치(InstancedMesh) count · scene 부착 · 화살은 기존 3D 상자 유지 · 사라지면 count 0
      4) 초승달 부메랑 — 3D 토러스 아크 메시 회전 비행 · 쌍도끼는 기존 axePool(무접촉)
      5) 전체 프레임 — 장면의 2D Sprite 는 음식 픽업뿐(무기 아이콘 스프라이트 0) · 3D 풀 visible 유지
*/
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
const THREE = require(P('lib/three.min.js'));
const V101SRC = read('js/petland-v101.js');
const ARC = read('js/petland-arcade.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);

/* ================================================================ A) 문법 · 정적 게이트 */
console.log('\n=== [A] node --check · 정적 게이트 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-v101.js', 'js/petland-arcade.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 2파일 통과', okAll, msg);

  ok('v101: 무기 2D 아이콘 경로(assets/artpack/survival-aqua) 0', V101SRC.indexOf('survival-aqua') < 0);
  const BANNED = ['whip.webp', 'lightning.webp', 'ice_lance.webp', 'boomerang.webp', 'fireball.webp', 'hellfire_meteor.webp', 'typhoon_axes.webp', 'thousand_daggers.webp', 'starlight_bow.webp', 'celestial_sword.webp', 'sanctuary_barrier.webp', 'sword.webp', 'axe.webp', 'dagger.webp', 'arrow.webp', 'aura.webp'];
  const leaked = BANNED.filter(f => V101SRC.indexOf(f) >= 0);
  ok('v101: 공중 아이콘 스프라이트 16종 참조 0', leaked.length === 0, leaked);
  ok('v101: 3D 풀(boltPool·axePool·spinOrbs)을 숨기던 코드 0', V101SRC.indexOf('S.boltPool.forEach') < 0 && V101SRC.indexOf('S.axePool.forEach') < 0 && V101SRC.indexOf('S.spinOrbs.forEach') < 0);
  ok('v101: 채찍 3D 훅 W.svWhipLash 구현 · CPL_V149_WhipRibbon', /W\.svWhipLash\s*=\s*function/.test(V101SRC) && V101SRC.indexOf('CPL_V149_WhipRibbon') >= 0);
  ok('v101: 번개 3D 스트립 — CPL.V144VFX.strike 연동', /V\.strike\(S\.scene, \{ x: fx, y: 1\.32, z: fz \}/.test(V101SRC));
  ok('v101: 얼음창·단검 3D 배치 — V.getWeaponBatch 연동 · S._v149NoBox', /V\.getWeaponBatch\(key, 128, S\.scene\)/.test(V101SRC) && V101SRC.indexOf('S._v149NoBox') >= 0);
  ok('v101: 초승달 부메랑 3D 메시(CPL_V149_Boomerang · TorusGeometry)', V101SRC.indexOf('CPL_V149_Boomerang') >= 0 && /new T\.TorusGeometry\(0\.36, 0\.075/.test(V101SRC));
  ok('v101: 음식 픽업 3종 메타 유지(2D 텍스처 로드 0 · 3D 메시 풀)', V101SRC.indexOf("'food-golden'") >= 0 && V101SRC.indexOf("'food-spicy'") >= 0 && V101SRC.indexOf("'food-soup'") >= 0 && V101SRC.indexOf('TextureLoader') < 0 && V101SRC.indexOf('new THREE.Sprite(') < 0);

  ok('arcade.js: 채찍 분기 → W.svWhipLash(S, { x: P.x, z: P.z, ang: baseA, len: _len, side: sgn ... })', /W\.svWhipLash\(S, \{ x: P\.x, z: P\.z, ang: baseA, len: _len, side: sgn, evolved: ev, color: _cols\[1\]/.test(ARC));
  ok('arcade.js: 번개 체인 좌표 — S.zaps.push({ x, z, t: 0.24, fx: _pfx, fz: _pfz, col: def.col })', /S\.zaps\.push\(\{ x: e\.x, z: e\.z, t: 0\.24, fx: _pfx, fz: _pfz, col: def\.col \}\)/.test(ARC));
  ok('arcade.js: 얼음창·단검 projMesh 상자 생략 (_v149NoBox)', /S\._v149NoBox && \(pr\.sub === 'ice' \|\| pr\.sub === 'dagger'\)/.test(ARC));
  ok('arcade.js: 기존 3D 풀(boltPool·axePool·spinOrbs·holySteel) 유지', ARC.indexOf('S.boltPool[bi++]') >= 0 && ARC.indexOf('S.axePool[ai++]') >= 0 && ARC.indexOf('S.spinOrbs.length') >= 0 && ARC.indexOf('function svUpdateHoly()') >= 0);
  ok('SAVE_KEY / SAVE_VERSION 불변 — v37 세이브 키 유지 · v101 이 세이브 키를 건드리지 않음', read('js/petland-v143-story.js').indexOf('cube-pet-land-v37-save') >= 0 && V101SRC.indexOf('SAVE_KEY') < 0 && V101SRC.indexOf('SAVE_VERSION') < 0);

  /* 무접촉 파일 무변경 (git 이 있을 때만) — v149 통합 머지에서는 형제 브랜치(토스트·저사양·폴리시)가 정당하게 수정하므로
     채찍 브랜치 자체 커밋(2c62823 vs 기준 c3e7cdf) 기준으로 검사한다. */
  try {
    const NO_TOUCH = ['js/petland-v105.js', 'js/petland-v108-aqua3d.js', 'js/petland-lowspec.js', 'js/game.js', 'js/petland-v96-fx.js', 'js/petland-v143-vfx.js', 'js/petland-arcade-ui.js', 'js/petland-aqua-traits.js', 'style-v148-title-returning.css'];
    const r = spawnSync('git', ['diff', '--name-only', 'c3e7cdf', '2c62823', '--'].concat(NO_TOUCH), { cwd: ROOT, encoding: 'utf8' });
    if (r.status === 0) ok('무접촉 9파일 변경 0 (채찍 브랜치 2c62823 vs c3e7cdf)', String(r.stdout || '').trim() === '', String(r.stdout || '').trim());
  } catch (e) {}
}

/* ================================================================ B) 실제 v101 로드 (jsdom + THREE r149 + V143VFX/V144VFX) */
console.log('\n=== [B] petland-v101.js 실동작 — True-3D 채찍·번개·얼음창·부메랑 ===');
const dom = new JSDOM(`<!doctype html><html><head></head><body>
  <div id="arcadeHubModal" class="v9-modal"><div class="v9-sheet"><div id="arcadeBody" class="arcade-body"></div></div></div>
  <div id="arcadePlay"></div></body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
const win = dom.window;
try { win.HTMLCanvasElement.prototype.getContext = function () { return null; }; } catch (e) {}
win.THREE = THREE;
try { THREE.TextureLoader = function () { this.load = function () { return new THREE.Texture(); }; }; } catch (e) {}
const D = win.CPL = win.CPL || {};
D.ARCADE_GAMES = { tileking: { ko: '펫 타일 킹' }, aqua: { ko: '펫 아쿠아' }, rush: { ko: '펫 러시' }, survival: { ko: '펫 서바이벌' }, match3: { ko: '매치3' } };
D.ARCADE_GAME_ORDER = ['tileking', 'aqua', 'rush', 'survival', 'match3'];
D.ARCADE_MASTER_MAX = 20;
D.game = { arcade: { master: { lv: 1, xp: 0 }, shop: { tickets: 0, gems: 0 }, games: {} }, treats: 0, furniture: {}, hero: { cls: 'knight' } };
D.arcadeCounter = () => 0; D.save = () => {}; D.app = { mode: 'field' };
const WSTUB = { updateArcade: function () { return null; }, particleScale: 1, quality: 'high', tex: {}, ASSETS: { vfx: {} }, arcade: null, SV_THEMES: {}, SV_THEME_ORDER: [] };
D.W = WSTUB;
D.UI = { arcade: { renderHub() {}, closeHub() {}, hideResult() {}, openWorldMap() {}, startFromHub() {}, showResult() {}, updateHubLive() {}, hubMode: {} }, icon: () => '<span class="ico"></span>', ICON: {}, closeMenu() {}, openCreator() {}, toast() {} };
win.GameAudio = { open() {} };

let loadErr = null;
try { win.eval(read('js/petland-v143-vfx.js')); } catch (e) { loadErr = 'v143vfx load: ' + e.stack; }
try { if (!loadErr) win.eval(read('js/petland-v144-true3d-vfx.js')); } catch (e) { loadErr = 'v144vfx load: ' + (e.stack || e); }
try { if (!loadErr) win.eval(read('js/petland-v101.js')); } catch (e) { loadErr = 'v101 load: ' + (e.stack || e); }
if (loadErr) { console.error('LOAD ERROR:', loadErr); process.exit(2); }
const V101 = D.V101, V144 = D.V144VFX, V143 = D.V143VFX, W = D.W, T = THREE;
ok('로드: V101 · CPL.V144VFX · CPL.V143VFX · W.svWhipLash', !!V101 && !!V144 && !!V143 && typeof W.svWhipLash === 'function');
ok('V101.v149.state — 무기 아이콘 키 0 · 음식 3종만', V101.v149.state().weaponArtpackKeys.length === 0 && V101.v149.state().artpackKeys.length === 3, V101.v149.state().artpackKeys);
ok('채찍 상수: 수명 0.22s · 스트레치 0.09s', V101.v149.state().whipLife === 0.22 && V101.v149.state().whipStretch === 0.09);

let bursts = [];
function makeS() {
  const S = {
    scene: new T.Scene(), cfg: {}, t: 1.0, kills: 0,
    player: { x: 0, z: 0, face: 0 }, weapons: [], projectiles: [], enemies: [], zaps: [], foods: [],
    fx: { burst(x, y, z, o) { bursts.push({ x, y, z, o }); } }
  };
  W.arcade = { active: 'survival', sv: S };
  return S;
}
function tick(dt) { W.updateArcade(dt, { x: 0, z: 0 }); }

/* ---------- 1) 채찍 3D 리본 + 끝단 금빛 스냅 스파크 ---------- */
{
  bursts = [];
  V144.update(2); /* 잔여 정리 */
  const S = makeS(); S.t = 1.0;
  const lash = W.svWhipLash(S, { x: 0, z: 0, ang: Math.PI / 2, len: 5.0, side: 1, color: 0x7fe6ff, hits: 2, y: 0.98 });
  ok('svWhipLash: 3D 리본 메시 반환 (CPL_V149_WhipRibbon)', !!lash && !!lash.mesh && lash.mesh.isMesh === true && lash.mesh.isSprite !== true && lash.mesh.name === 'CPL_V149_WhipRibbon');
  const mesh = lash.mesh, geo = mesh.geometry;
  ok('채찍 리본 재질: ShaderMaterial · Additive · DoubleSide · depthWrite false · toneMapped false', mesh.material.isShaderMaterial && mesh.material.blending === T.AdditiveBlending && mesh.material.side === T.DoubleSide && mesh.material.depthWrite === false && mesh.material.toneMapped === false);
  ok('채찍 리본 지오메트리: BufferGeometry · 정점 30 · 인덱스 84 · uv 30', geo.isBufferGeometry && geo.attributes.position.count === 30 && geo.index.count === 84 && geo.attributes.uv.count === 30);
  ok('채찍 리본: scene 에 부착 · visible', mesh.parent === S.scene && mesh.visible === true);

  /* 0.09s 스트레치 완료 프레임 — 뻗는 방향(ang=π/2 → +X) 길이 = len */
  tick(0.09);
  const pos = geo.attributes.position;
  let maxX = -1e9, minX = 1e9, maxLat = 0, minY = 1e9, maxY = -1e9, pairDy = 0, pairDz = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (!isFinite(x) || !isFinite(y) || !isFinite(z)) { maxX = NaN; break; }
    maxX = Math.max(maxX, x); minX = Math.min(minX, x); maxLat = Math.max(maxLat, Math.abs(z)); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  ok('채찍 리본: 뻗는 방향 최대 도달 = len (5.0m)', isFinite(maxX) && near(maxX, 5.0, 0.02) && minX < 0.6, [+minX.toFixed(2), +maxX.toFixed(2)]);
  ok('채찍 리본: 가로 곡선 휨 > 0.5m (직선 아님)', maxLat > 0.5, +maxLat.toFixed(3));
  ok('채찍 리본: 높이 변화(0.34 떠올랐다 내려앉음) > 0.25m', (maxY - minY) > 0.25, +(maxY - minY).toFixed(3));
  /* 중간 지점(i=7 → u=0.5) 폭 쌍의 3D 뱅크: y·z 모두 벌어져 있어야 한다 (평면 빌보드 아님) */
  { const i0 = 7 * 2; pairDy = Math.abs(pos.getY(i0) - pos.getY(i0 + 1)); pairDz = Math.abs(pos.getZ(i0) - pos.getZ(i0 + 1)); }
  ok('채찍 리본: 뱅크드 3D 폭 — 중간 폭쌍 Δy>0.08 · Δz>0.05', pairDy > 0.08 && pairDz > 0.05, [+pairDy.toFixed(3), +pairDz.toFixed(3)]);
  /* 끝단(u=1)은 뾰족 */
  { const iEnd = 14 * 2; const dEnd = Math.hypot(pos.getX(iEnd) - pos.getX(iEnd + 1), pos.getY(iEnd) - pos.getY(iEnd + 1), pos.getZ(iEnd) - pos.getZ(iEnd + 1)); ok('채찍 리본: 끝단 폭 0 (뾰족)', dEnd < 1e-5, dEnd); }

  /* 끝단 금빛 스냅 스파크 */
  ok('스냅 스파크: 3D 사면체 파편(V144VFX.shards) + 방향성 옥타헤드론(V143VFX._sparks) + 별빛 버스트', V144.shards.length > 0 && V143._sparks.length > 0 && bursts.length > 0, [V144.shards.length, V143._sparks.length, bursts.length]);
  ok('스냅 스파크: 끝단 좌표 = (len, y-0.22, 가로곡선+hook) 부근', bursts.length > 0 && near(bursts[0].x, 5.0, 0.05) && bursts[0].z < -0.5 && bursts[0].y < 0.9, bursts[0] ? [+bursts[0].x.toFixed(2), +bursts[0].y.toFixed(2), +bursts[0].z.toFixed(2)] : null);
  ok('V101.v149.state — snaps 1 · plays 1 · active 1', V101.v149.state().whipSnaps === 1 && V101.v149.state().whipPlays === 1 && V101.v149.state().whipActive === 1);

  /* 페이드 → 0.22s 수명 만료 후 풀 회수 */
  tick(0.07); /* t=0.16 */
  const opMid = mesh.material.uniforms.uOpacity.value;
  ok('채찍 리본: 페이드 구간(0.16s) 불투명도 0.95→하강', opMid < 0.9 && opMid > 0.1, +opMid.toFixed(3));
  tick(0.07); /* t=0.23 ≥ 0.22 */
  ok('채찍 리본: 0.22s 수명 종료 → 비표시 · active 0 · 풀 회수 1', mesh.visible === false && V101.v149.state().whipActive === 0 && V101.v149.state().whipPool === 1);

  /* 풀 재사용 — 두 번째 채찍은 같은 메시 재사용, scene 자식 수 증가 0 */
  const kids = S.scene.children.length;
  const lash2 = W.svWhipLash(S, { x: 1, z: 1, ang: -Math.PI / 2, len: 4.4, side: -1, color: 0xfff3b0, evolved: true });
  ok('채찍 리본 풀 재사용: 같은 메시 · scene 자식 수 불변 · active 1', lash2 && lash2.mesh === mesh && S.scene.children.length === kids && V101.v149.state().whipActive === 1);
  tick(0.05);
  ok('진화(금빛) 채찍: 색상 uniform 0xfff3b0 적용', mesh.material.uniforms.uColor.value.getHex() === 0xfff3b0);
  tick(0.1); tick(0.1); /* 0.05 + 0.1 + 0.1 = 0.25 ≥ 0.22 (프레임 dt 상한 0.1s) */
  ok('두 번째 채찍도 0.22s 안에 회수', V101.v149.state().whipActive === 0 && mesh.visible === false);
}

/* ---------- 2) 번개 사슬 — 24fps 프랙탈 3D 스트립 ---------- */
{
  V144.update(2);
  const S = makeS(); S.t = 2.0;
  const before = V144.strikes.length;
  S.zaps = [{ x: 3, z: 2, t: 0.24, fx: 0, fz: 0, col: 0xfff07a }, { x: 5, z: -1, t: 0.24, fx: 3, fz: 2, col: 0xfff07a }];
  tick(0.016);
  ok('번개 3D 스트립 2개 생성 (체인 링크 수만큼)', V144.strikes.length === before + 2);
  const st0 = V144.strikes[before], st1 = V144.strikes[before + 1];
  ok('스트립0: CPL_V144_LightningStrip · ShaderMaterial addive', !!st0 && st0.mesh.name === 'CPL_V144_LightningStrip' && st0.mesh.isMesh && st0.mesh.material.isShaderMaterial && st0.mesh.material.blending === T.AdditiveBlending);
  const p0 = st0.mesh.geometry.attributes.position;
  ok('스트립0: 플레이어(0,1.32,0) → 적(3,1.02,2)', near(p0.getX(0), 0, 0.2) && near(p0.getY(0), 1.32, 0.2) && near(p0.getZ(0), 0, 0.2) && near(p0.getX(18), 3, 0.25) && near(p0.getY(18), 1.02, 0.25) && near(p0.getZ(18), 2, 0.25), [p0.getX(0), p0.getY(0), p0.getX(18), p0.getY(18), p0.getZ(18)]);
  const p1 = st1.mesh.geometry.attributes.position;
  ok('스트립1: 적1(3,2) → 적2(5,-1) 체인 연결', near(p1.getX(0), 3, 0.25) && near(p1.getZ(0), 2, 0.25) && near(p1.getX(18), 5, 0.25) && near(p1.getZ(18), -1, 0.25), [p1.getX(0), p1.getZ(0), p1.getX(18), p1.getZ(18)]);
  ok('번개 2D 스프라이트 0 — 장면 Sprite 0', S.scene.children.filter(o => o.isSprite).length === 0);
  tick(0.016);
  ok('같은 zap 은 한 번만 — 중복 스트립 0', V144.strikes.length === before + 2);
  V144.update(0.1); V144.update(0.1); V144.update(0.1); /* V144VFX.update 프레임 상한 0.1s × 3 = 0.3s */
  ok('V144VFX.update 로 번개 스트립 소멸 (수명 0.24s)', V144.strikes.length === before);
}

/* ---------- 3) 얼음창 · 단검 — CPL.V144VFX 3D 무기 배치 ---------- */
{
  const S = makeS(); S.t = 3.0;
  S.projectiles = [
    { kind: 'straight', sub: 'ice', x: 2, z: 3, vx: 0, vz: 24, col: 0x9fe0ff, size: 1.2 },
    { kind: 'straight', sub: 'dagger', x: -2, z: 1, vx: 10, vz: 20, col: 0x8ce690, size: 0.55 },
    { kind: 'straight', sub: 'arrow', x: 0, z: 5, vx: 0, vz: 27, col: 0x7fe0c0, size: 0.9 }
  ];
  tick(0.016);
  ok('v101: S._v149NoBox = true (arcade.js projMesh 상자 생략 플래그)', S._v149NoBox === true);
  const bs = V144.batches;
  ok('얼음창: 3D 무기 배치 ice count 1 · mode model', !!bs.ice && bs.ice.count === 1 && bs.ice.mode === 'model');
  ok('단검: 3D 무기 배치 dagger count 1 · mode model', !!bs.dagger && bs.dagger.count === 1 && bs.dagger.mode === 'model');
  ok('화살: 3D 배치 미사용 (기존 3D 발광 상자 projMesh 유지) · arrow 배치 없음', !bs.arrow && !bs.rapid);
  ok('배치 레이어가 S.scene 에 부착', bs.ice.layers.length > 0 && bs.ice.layers.every(L => L.mesh.parent === S.scene));
  const mLayer = bs.ice.layers.find(L => L.role === 'mesh') || bs.ice.layers[0];
  const m4 = new T.Matrix4(); mLayer.mesh.getMatrixAt(0, m4);
  const wp = new T.Vector3().setFromMatrixPosition(m4);
  ok('얼음창 인스턴스 위치 ≈ (2, 0.94, 3)', near(wp.x, 2, 0.9) && near(wp.y, 0.94, 0.9) && near(wp.z, 3, 0.9), [+wp.x.toFixed(2), +wp.y.toFixed(2), +wp.z.toFixed(2)]);
  ok('배치 트레일 레이어 존재 (3D 리본 꼬리)', bs.ice.layers.some(L => L.role === 'trail'));
  S.projectiles = [];
  tick(0.016);
  ok('투사체 사라지면 3D 배치 count 0 (잔상 0)', bs.ice.count === 0 && bs.dagger.count === 0);
}

/* ---------- 4) 초승달 부메랑 — 3D 토러스 아크 회전 비행 ---------- */
{
  const S = makeS(); S.t = 1.0;
  S.projectiles = [{ kind: 'boom', sub: 'boomerang', x: 1, z: 2, ang: 0, dist: 3, maxD: 8, col: 0x7fe0c8 }, { kind: 'boom', x: 0, z: 0, ang: 0, dist: 1, maxD: 8, col: 0xb08cff }];
  tick(0.016);
  const pool = S._v149Boom;
  ok('부메랑 3D 풀 12개 생성 · 표시 1개 (쌍도끼는 arcade.js axePool 담당)', !!pool && pool.length === 12 && pool.filter(g => g.visible).length === 1);
  const g = pool.find(x => x.visible);
  const arcY = Math.sin((3 / 8) * Math.PI) * 1.35 + 0.45;
  ok('부메랑 그룹: CPL_V149_Boomerang · 위치(1, arcY, 2) · 3D TorusGeometry 초승달', g.name === 'CPL_V149_Boomerang' && near(g.position.x, 1, 1e-6) && near(g.position.z, 2, 1e-6) && near(g.position.y, arcY, 1e-6) && g.children[0].isMesh && g.children[0].geometry.type === 'TorusGeometry');
  const rot1 = g.rotation.y; S.t = 1.1; tick(0.016);
  ok('부메랑 고속 회전 (0.1s 에 +1.7rad 이상)', g.rotation.y - rot1 > 1.6, +(g.rotation.y - rot1).toFixed(2));
  S.projectiles = []; tick(0.016);
  ok('투사체 없으면 부메랑 메시 전부 숨김', pool.every(x => !x.visible));
}

/* ---------- 5) 전체 프레임 — 무기 2D 아이콘 스프라이트 0 · 3D 풀 visible 유지 ---------- */
{
  const S = makeS(); S.t = 4.0;
  S.boltPool = [{ g: { visible: true } }]; S.axePool = [{ visible: true }]; S.spinOrbs = [{ visible: true }];
  S.weapons = [{ id: 'whip', lvl: 2, cdT: 0.9 }, { id: 'aura', lvl: 1, cdT: 0 }, { id: 'holy', lvl: 1, cdT: 0 }, { id: 'lightning', lvl: 1, cdT: 0 }];
  S.slashes = [{ t: 0.1, max: 0.3 }];
  S.projectiles = [
    { kind: 'bolt', x: 1, z: 1, splash: 0.6, tx: 2, tz: 2 }, { kind: 'boom', x: 1, z: 1, ang: 0, dist: 1, maxD: 6 },
    { kind: 'boom', sub: 'boomerang', x: 0, z: 1, ang: 0, dist: 2, maxD: 6 }, { kind: 'straight', sub: 'ice', x: 1, z: 0, vx: 0, vz: 10 },
    { kind: 'straight', sub: 'dagger', x: 0, z: 0, vx: 1, vz: 10 }, { kind: 'straight', sub: 'arrow', x: 2, z: 0, vx: 0, vz: 10 }
  ];
  S.foods = [{ kind: 'golden', x: 3, z: 3 }, { kind: 'spicy', x: -3, z: 2 }];
  W.arcade = { active: 'survival', sv: S };
  tick(0.016);
  const allSprites = S.scene.children.filter(o => o.isSprite);
  const sprites = allSprites.filter(o => o.visible);
  ok('v101: 3D 풀(boltPool·axePool·spinOrbs)을 숨기지 않는다', S.boltPool[0].g.visible === true && S.axePool[0].visible === true && S.spinOrbs[0].visible === true);
  /* v168: 지상 픽업도 3D 메시 — 씬 Sprite 0 */
  ok('v101: 씬 2D Sprite 0 — 음식 픽업도 3D 메시(v168)', sprites.length === 0 && allSprites.length === 0, [sprites.length, allSprites.length]);
  ok('v101: 3D 픽업 풀 — S._v101 키는 food-* 뿐이며 값은 THREE.Group', Object.keys(S._v101 || {}).every(k => k.indexOf('food-') === 0) && Object.values(S._v101 || {}).every(arr => arr.every(g => g.isGroup)), Object.keys(S._v101 || {}));
  const foodGroups = [];
  S.scene.traverse(o => { if (o.isGroup && /^v101Food3D_/.test(o.name) && o.visible) foodGroups.push(o); });
  ok('v101: 음식 픽업은 지상에 3D 로 표시(position = food x,z)', foodGroups.some(g => near(g.position.x, 3, 0.01) && near(g.position.z, 3, 0.01)) && foodGroups.some(g => near(g.position.x, -3, 0.01) && near(g.position.z, 2, 0.01)), foodGroups.map(g => [g.name, +g.position.x.toFixed(2), +g.position.z.toFixed(2)]));
  /* 채찍 cdT 가 높아도 더 이상 채찍 아이콘 스프라이트를 만들지 않는다 (보이는 Sprite 수 불변 = 0) */
  S.t = 4.2; tick(0.016);
  ok('v101: 채찍 cdT 구간에도 Sprite 추가 0', S.scene.children.filter(o => o.isSprite && o.visible).length === 0);
}

console.log('\n============================================================');
console.log('  v149 WHIP 3D VFX TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL) { console.log('FAILS:', FAILS.join('\n')); process.exit(1); }
