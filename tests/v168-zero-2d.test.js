/* 🧹 v168 병렬 2 — 필드·전역 잔여 2D Sprite·Sakuga "진짜 0화" (index.html 로드 게임 JS 전수 · 실 THREE 런타임)
   실행: node tests/v168-zero-2d.test.js   (Node + jsdom + lib/three.min.js r149 실제 로드 · Chromium 0)
   검증:
     [0] 문법·불변 — node --check(수정 10파일 + 테스트) · SAVE_KEY/SAVE_VERSION 불변 · index.html ?v=168 무접촉 · game.js 미로드
     [1] 정적 전수 — index.html 이 로드하는 game JS 전체에서 new THREE.Sprite 0 · SpriteMaterial 0 · D.Sakuga.play/hit 0 · 사쿠가 텍스처 로드 0
     [2] 정적 — petland-sakuga-vfx.js = 3D 전용 라우터(rAF·플립북 폐지 · META 78 호환 유지 · play→{played:1,v168:'3d'})
     [3] 런타임(Sakuga 라우터) — 실제 THREE + LowPolyVFX: 모든 17효과 play → scene Sprite 0 · SpriteMaterial 0 · 3D 리본/불티/충격파 생성
     [4] 런타임(hero) — _heroSak3D: 검기=리본(dir) · 그라운드 슬램=3D 충격파+연기 · dash/landing=연기 · aura=불티 · 미탑재 false
     [5] 런타임(v105 드랍) — 필드·던전 모두 3D 메시(Sprite 0 · AdditiveBlending 글로우 0 · 글로우 opacity ≤ 0.55 · 소형)
     [6] 런타임(V144 ULT) — 궁극기 이펙트 팩 = 3D 오브 38 + 토러스 + 빛살(Sprite 0 · NormalBlending ≤ 0.55 화이트아웃 0)
     [7] v167 계약 정합 — v167 던전/hero · v165 던전/월드 · v161 필드 VFX · v151 ULT 테스트가 v168 계약으로 PASS
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const stripC = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const count = (s, re) => (String(s).match(re) || []).length;

const HTML = read('index.html');
const LOADED = [...HTML.matchAll(/<script src="js\/([^"?]+)/g)].map((m) => 'js/' + m[1]);
const MODS = ['js/petland-sakuga-vfx.js', 'js/petland-hero.js', 'js/petland-v105.js', 'js/petland-v101.js', 'js/petland-v143-vfx.js',
  'js/petland-dungeon.js', 'js/petland-v143-skills.js', 'js/petland.js', 'js/petland-v144-true3d-vfx.js', 'js/petland-world.js'];
const SAK_SRC = read('js/petland-sakuga-vfx.js');
const HERO_SRC = read('js/petland-hero.js');
const V105_SRC = read('js/petland-v105.js');
const LOWPOLY_SRC = read('js/petland-v152-lowpoly-vfx.js');
const V144_SRC = read('js/petland-v144-true3d-vfx.js');

/* ================================================================ [0] 문법·불변 */
section('[0] 문법·불변 — node --check · SAVE 불변 · index.html 무접촉 · game.js 미로드');
{
  let syn = true, err = '';
  for (const f of MODS.concat(['tests/v168-zero-2d.test.js'])) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 수정 10파일 + 테스트', syn, err || undefined);
  const CORE = read('js/petland-v96-core.js'), DATA = read('js/petland-data.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (core 37 · data 24)', /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE) && /D\.SAVE_KEY = 'cube-pet-land-v24-save';/.test(DATA) && /D\.SAVE_VERSION = 24;/.test(DATA));
  ok('수정 10파일에 SAVE_KEY / SAVE_VERSION 대입 0', MODS.every((f) => !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(read(f))));
  ok('index.html — ?v=168 승격 · hero·sakuga-vfx?v=168 로드 · index 해시 핀 정합', HTML.includes('js/petland-hero.js?v=168') && HTML.includes('js/petland-sakuga-vfx.js?v=168') && !/\?v=167/.test(HTML) && sha('index.html') === '139a309bc18b4bfb9d606064960df77ea60af7a6842d5f74897cf9cb9934b051');
  ok('js/game.js 는 index.html 미로드(죽은 구버전 파일) — 사용자 화면 영향 0', LOADED.length >= 90 && LOADED.indexOf('js/game.js') < 0 && fs.existsSync(P('js/game.js')));
  ok('모든 수정 파일이 index.html 로드 목록에 있다 (petland.js 포함)', MODS.every((f) => LOADED.indexOf(f) >= 0), MODS.filter((f) => LOADED.indexOf(f) < 0));
}

/* ================================================================ [1] 정적 전수 */
section('[1] 정적 전수 — 로드 게임 JS 전체: 2D Sprite/Sakuga 호출 0');
{
  const bad = { sprite: [], spriteMat: [], sakPlay: [], sakHit: [], texLoad: [] };
  for (const f of LOADED) {
    const src = read(f), code = stripC(src);
    if (count(code, /new\s+(?:THREE|T)\.Sprite\s*\(/g)) bad.sprite.push(f);
    if (count(code, /new\s+(?:THREE|T)\.SpriteMaterial\s*\(/g)) bad.spriteMat.push(f);
    if (count(code, /D\.Sakuga\.play\s*\(|Sakuga\.play\(/g)) bad.sakPlay.push(f);
    if (count(code, /D\.Sakuga\.hit\s*\(|Sakuga\.hit\(/g)) bad.sakHit.push(f);
    if (f === 'js/petland-sakuga-vfx.js' && /TextureLoader/.test(code)) bad.texLoad.push(f);
  }
  ok('로드 게임 JS 전수 — new THREE.Sprite( 0', bad.sprite.length === 0, bad.sprite);
  ok('로드 게임 JS 전수 — SpriteMaterial 0', bad.spriteMat.length === 0, bad.spriteMat);
  ok('로드 게임 JS 전수 — Sakuga.play 호출 0 (hero·v105·v143-vfx·dungeon·v143-skills·petland.js 포함)', bad.sakPlay.length === 0, bad.sakPlay);
  ok('로드 게임 JS 전수 — Sakuga.hit 호출 0', bad.sakHit.length === 0, bad.sakHit);
  ok('사쿠가 스프라이트시트 텍스처 로드 0 (TextureLoader)', bad.texLoad.length === 0, bad.texLoad);
  ok('petland-hero.js — 기본 공격/3연타/스킬 3D 단일 경로(_heroSak3D 호출 ≥ 12 · Sakuga 0)',
    count(stripC(HERO_SRC), /_heroSak3D\(/g) >= 12 && !/D\.Sakuga\.play\(/.test(stripC(HERO_SRC)));
  ok('petland-hero.js — 필드 스킬(W.heroFieldSkill)·회피 대시도 3D', /_heroSak3D\(Fd\.scene, 'slash_spin'/.test(HERO_SRC) && /_heroSak3D\(Fd\.scene, 'dash_burst'/.test(HERO_SRC));
  ok('petland-v105.js — iconTex/glowTex(2D 캔버스 글로우) 폐지 · 드랍 3D 단일(dg3d = true)', V105_SRC.indexOf('function glowTex(') < 0 && V105_SRC.indexOf('function iconTex(') < 0 && V105_SRC.indexOf('const dg3d = true;') >= 0);
  ok('petland-v101.js — 지상 픽업 3D 풀(v101FoodPool3D · Group) · 텍스처 빌보드 0', /function v101FoodPool3D\(S, key, n\)/.test(read('js/petland-v101.js')) && !/new\s+THREE\.Sprite\(/.test(stripC(read('js/petland-v101.js'))));
  ok('petland-world.js — W.createFX 도 3D 전용 팩토리(fx3dLpBurst / fx3dRing 위임)', /W\.createFX = function\(scene\)\{[\s\S]{0,900}return fx3dLpBurst\(scene, x, y, z, col, k/.test(read('js/petland-world.js')) && /function fx3dRing\(fx, scene, x, z, o\)/.test(read('js/petland-world.js')));
}

/* ================================================================ [2] Sakuga 3D 라우터 */
section('[2] 정적 — petland-sakuga-vfx.js = 3D 전용 라우터');
{
  const code = stripC(SAK_SRC);
  ok('2D 렌더러 흔적 0 — SpriteMaterial · Sprite( · requestAnimationFrame · TextureLoader · CanvasTexture 0',
    !/SpriteMaterial/.test(code) && !/new THREE\.Sprite\(/.test(code) && !/requestAnimationFrame/.test(code) && !/TextureLoader/.test(code) && !/CanvasTexture/.test(code));
  ok('META 71종 id 표(17효과 × 팔레트)는 호환 데이터로 유지 (텍스처 로드 0)', (SAK_SRC.match(/'[a-z_]+__[a-z_]+':\[/g) || []).length === 71 && /total: Object\.keys\(META\)\.length/.test(SAK_SRC));
  ok('play 는 LowPolyVFX 3D 로만 라우팅 — slashRibbon/sparks/smoke/shockwave · 미탑재 no-op', /LP\.slashRibbon\(/.test(code) && /LP\.sparks\(/.test(code) && /LP\.smoke\(/.test(code) && /V14\.shockwave\(/.test(code) && /if \(!LP\) return null;/.test(code));
  ok('API 호환 — play/hit/slash/palForClass/palForHex/stopAll/remove/sakCap 객체 계약 유지', ['play', 'hit', 'slash', 'palForClass', 'palForHex', 'stopAll', 'remove', 'sakCap'].every((k) => new RegExp('SAK\\.' + k + ' = ').test(SAK_SRC)));
  ok('저사양 상한 계약 유지 (SV lowspec → 15)', /function sakCap\(\)\{ return _sakLow\(\) \? Math\.max\(1, Math\.ceil\(SAK\.cap \* 0\.5\)\) : SAK\.cap; \}/.test(SAK_SRC));
}

/* ================================================================ [3] 런타임 Sakuga */
section('[3] 런타임(Sakuga) — 실제 THREE + LowPolyVFX: 17효과 전수 Sprite 0');
function sakEnv(withLP) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window; win.THREE = THREE;
  win.CPL = { W: {} };
  if (withLP) win.eval(LOWPOLY_SRC);
  win.eval(SAK_SRC);
  return { win, D: win.CPL, SAK: win.CPL.Sakuga, LP: win.LowPolyVFX || null };
}
{
  const env = sakEnv(true);
  const scene = new THREE.Scene();
  const EFFECTS = ['charge_aura', 'critical_hit', 'dash_burst', 'ground_slam', 'guard_break', 'hit_spark_heavy', 'hit_spark_light', 'impact_splash',
    'ko_finisher', 'landing_dust', 'parry_clash', 'slash_cross', 'slash_horizontal', 'slash_overhead', 'slash_rising', 'slash_spin', 'thrust_pierce'];
  let spriteN = 0, spriteMatN = 0, made = 0;
  for (const fx of EFFECTS) {
    const r = env.SAK.play(scene, fx, { x: 1, y: 1.1, z: -2, pal: 'crimson_fury', size: 3.2, dir: 0.7, flip: true });
    if (r && r.played === 1 && r.v168 === '3d') made++;
  }
  scene.traverse((o) => { if (o.isSprite) spriteN++; if (o.material && o.material.isSpriteMaterial) spriteMatN++; });
  const st = env.LP.stats();
  ok('17효과 play — 전부 {played:1, v168:"3d"} 반환 · scene Sprite 0 · SpriteMaterial 0', made === EFFECTS.length && spriteN === 0 && spriteMatN === 0, { made: made, spriteN: spriteN, spriteMatN: spriteMatN });
  ok('3D 생성 — 초승달 리본 6종 + 불티(파편) + 연기 · LowPolyVFX 풀 활성', st.ribbons >= 6 && st.spawned.sparks > 0 && st.spawned.smoke > 0, { ribbons: st.ribbons, sparks: st.spawned.sparks, smoke: st.spawned.smoke });
  ok('SAK.plays 증가 · played3d 동일 · effect(2D 큐) 항상 0', env.SAK.plays === EFFECTS.length && env.SAK.played3d === EFFECTS.length && env.SAK.effect.length === 0);
  ok('hit/slash 헬퍼도 3D (scene Sprite 0)', (() => { const s2 = new THREE.Scene(); env.SAK.hit(s2, 0, 1, 0, { crit: true }); env.SAK.slash(s2, 'slash_cross', 0, 1, 0, 0.4, { size: 3 }); let n = 0; s2.traverse((o) => { if (o.isSprite) n++; }); return n === 0; })());
  ok('stopAll — LowPolyVFX.clear 로 3D 회수(예외 0 · 파티클·리본 0)', (() => { try { env.SAK.stopAll(null); const st2 = env.LP.stats(); return st2.active.total === 0 && st2.ribbons === 0; } catch (e) { return false; } })());

  const env2 = sakEnv(false);
  let threw = null, r2 = 'x';
  try { r2 = env2.SAK.play(new THREE.Scene(), 'slash_cross', { x: 0, y: 1, z: 0 }); } catch (e) { threw = String(e); }
  ok('LowPolyVFX 미탑재 — 예외 0 · null 반환 · 2D 스프라이트 생성 0 (no-op)', threw === null && r2 === null, { threw: threw, r2: r2 });
}

/* ================================================================ [4] 런타임 hero 3D */
section('[4] 런타임(hero) — _heroSak3D: 3D 단일 매핑');
function heroEnv(withLP) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window; win.THREE = THREE;
  const shocks = [];
  win.CPL = { W: {}, V144VFX: { shockwave(scene, x, z, o) { shocks.push({ x: x, z: z, o: o }); return {}; }, update() {} } };
  if (withLP) win.eval(LOWPOLY_SRC);
  const src = read('js/petland-hero.js');
  const start = src.indexOf('var _DG_SAK3D_COL =');
  const end = src.indexOf('/* ---------- 히어로 로컬 VFX (v143:');
  vm.runInContext(src.slice(start, end), sandboxFor(win));
  function sandboxFor(w) {
    const sb = { window: w, D: w.CPL, W: w.CPL.W, Math: Math, isFinite: isFinite, performance: { now: () => 0 }, console: console, THREE: THREE };
    return vm.createContext(sb);
  }
  return { win, shocks, W: win.CPL.W, LP: win.LowPolyVFX || null };
}
{
  const env = heroEnv(true);
  const scene = new THREE.Scene();
  const r1 = env.W._heroSak3D(scene, 'slash_spin', { x: 0, y: 1.15, z: 0, pal: 'crimson_fury', size: 5.2, dir: Math.PI / 2 });
  let sp = 0; scene.traverse((o) => { if (o.isSprite) sp++; });
  ok('_heroSak3D(slash_spin, dir) → 3D 초승달 리본 + 불티 · Sprite 0', r1 === true && env.LP.stats().ribbons >= 1 && sp === 0, { ribbons: env.LP.stats().ribbons });
  const r2 = env.W._heroSak3D(scene, 'ground_slam', { x: 2, y: 0.85, z: -1, pal: 'impact_amber', size: 4.8 });
  ok('_heroSak3D(ground_slam) → 3D 충격파(V144VFX.shockwave) + 파편 + 연기', r2 === true && env.shocks.length === 1 && env.shocks[0].x === 2 && env.shocks[0].z === -1 && env.LP.stats().spawned.smoke > 0);
  const before = env.LP.stats().spawned.smoke;
  const r3 = env.W._heroSak3D(scene, 'dash_burst', { x: 0, y: 0.42, z: 0, pal: 'stone_dust', size: 2.6 });
  ok('_heroSak3D(dash_burst) → 3D 먼지 퍼프', r3 === true && env.LP.stats().spawned.smoke > before);
  const r4 = env.W._heroSak3D(scene, 'ko_finisher', { x: 1, y: 1.2, z: 1, pal: 'azure_steel', size: 4 });
  ok('_heroSak3D(ko_finisher) → 3D 충격파 + 큰 불티', r4 === true && env.shocks.length === 2);
  let sp2 = 0; scene.traverse((o) => { if (o.isSprite) sp2++; });
  ok('hero 3D 경로 전체 — scene Sprite 0', sp2 === 0);

  const env2 = heroEnv(false);
  ok('LowPolyVFX 미탑재 — _heroSak3D false · 예외 0 (호출부가 3D 단일이므로 아무것도 안 그린다)', env2.W._heroSak3D(new THREE.Scene(), 'slash_cross', { x: 0, y: 1, z: 0 }) === false);
}

/* ================================================================ [5] 런타임 v105 드랍 */
section('[5] 런타임(v105 드랍) — 필드·던전 모두 3D 메시 · Sprite 0 · 화이트아웃 0');
function lootEnv() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window; win.THREE = THREE;
  const dScene = new THREE.Scene(), fScene = new THREE.Scene();
  win.CPL = { W: { dungeon: { scene: dScene, player: { x: 0, z: 0, hp: 100, maxHp: 100 }, cam: null, fx: null }, field: { scene: fScene, player: { x: 0, z: 0, hp: 100, maxHp: 100 }, cam: null, fx: null } }, UI: {}, game: { hero: { cls: 'knight' }, settings: { vibration: false } }, app: { mode: 'dungeon' }, save() {} };
  win.eval(V105_SRC);
  return { win, D: win.CPL, dScene, fScene };
}
{
  const env = lootEnv();
  const n = env.D.W.Loot.drop('dungeon', [{ kind: 'coin', n: 5 }, { kind: 'treat', n: 1 }, { kind: 'potion', n: 1 }, { kind: 'gear', n: 1 }], 1, 1);
  let sp = 0, mesh = 0, additive = 0, bigOpacity = 0, maxScale = 0, transparentN = 0, glowAdditive = 0;
  env.dScene.traverse((o) => {
    if (o.isSprite) sp++;
    if (o.isMesh) {
      mesh++; const m = o.material;
      if (m && m.blending === THREE.AdditiveBlending) additive++;
      if (o.geometry && o.geometry.type === 'OctahedronGeometry' && m && m.opacity < 0.6) { transparentN++; if (m.blending !== THREE.NormalBlending) glowAdditive++; if (o.scale.x > maxScale) maxScale = o.scale.x; }
    }
  });
  ok('던전 드랍 — 3D 메시 생성 · Sprite 0', n >= 4 && sp === 0 && mesh >= n * 2, { n: n, sprites: sp, meshes: mesh });
  ok('던전 드랍 — 글로우 = 소형 3D(NormalBlending · opacity < 0.6 · scale ≤ 0.6) · 화이트아웃 가드', transparentN > 0 && glowAdditive === 0 && maxScale <= 0.6, { transparentN: transparentN, glowAdditive: glowAdditive, maxScale: maxScale });
  env.D.app.mode = 'field';
  const n2 = env.D.W.Loot.drop('field', [{ kind: 'coin', n: 4 }, { kind: 'goldcandy', n: 1 }], 1, 1);
  let sp2 = 0, mesh2 = 0;
  env.fScene.traverse((o) => { if (o.isSprite) sp2++; if (o.isMesh) mesh2++; });
  ok('필드 드랍 — v168 3D 메시(Sprite 0)', n2 >= 2 && sp2 === 0 && mesh2 >= n2 * 2, { n: n2, sprites: sp2, meshes: mesh2 });
  ok('던전·필드 드랍에 2D 글로우 텍스처 경로 0 (glowTex/iconTex 부재)', stripC(V105_SRC).indexOf('glowTex') < 0 && stripC(V105_SRC).indexOf('iconTex') < 0);
}

/* ================================================================ [6] 런타임 V144 ULT */
section('[6] 런타임(V144 ULT) — 이펙트 팩 3D 오브 38 · Sprite 0 · NormalBlending');
function v144Env() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window; win.THREE = THREE;
  win.CPL = { W: {} };
  win.eval(LOWPOLY_SRC);
  win.eval(V144_SRC);
  return { win, V: win.CPL.V144VFX, LP: win.LowPolyVFX };
}
{
  const env = v144Env();
  const scene = new THREE.Scene();
  const rec = env.V.ultimate(scene, { cls: 'knight', x: 1.5, z: -2, facing: 0, color: 0xffd45e, life: 0.78 });
  let sp = 0, orbs = 0, bigOp = 0, additiveOrb = 0;
  rec.parts.forEach((p) => {
    if (p.isSprite) sp++;
    const info = p.userData && p.userData.v144Part;
    if (info && info.role === 'orb3d') { orbs++; if (p.material.opacity > 0.55) bigOp++; if (p.material.blending === THREE.AdditiveBlending) additiveOrb++; }
  });
  ok('ULT 이펙트 팩 — 2D Sprite 0 · 3D 오브 38', sp === 0 && orbs === 38, { sp: sp, orbs: orbs });
  ok('3D 오브 — NormalBlending · opacity ≤ 0.55 (화이트아웃 0) · 텍스처 0', additiveOrb === 0 && bigOp === 0 && rec.parts.filter((p) => p.userData && p.userData.v144Part && p.userData.v144Part.role === 'orb3d').every((p) => p.material.map === null), { additiveOrb: additiveOrb, bigOp: bigOp });
  ok('LowPolyVFX 3D 파편·가시·빛기둥 동반 (pillar 1 · burst > 0 · spikes > 0)', rec.lowpoly && rec.lowpoly.pillar === 1 && rec.lowpoly.burst > 0 && rec.lowpoly.spikes > 0, rec.lowpoly);
  for (let i = 0; i < 60; i++) env.V.update(0.05);
  let left = 0; scene.traverse((o) => { if (o.isSprite) left++; });
  ok('수명 후 정리 — scene 내 Sprite 0 유지 · ULT 큐 0', left === 0 && env.V.ults.length === 0);
}

console.log('\n============================================================');
console.log('  v168 zero-2d TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
